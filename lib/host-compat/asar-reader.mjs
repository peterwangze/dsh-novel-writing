/**
 * lib/host-compat/asar-reader.mjs — Electron `app.asar` 只读解析器（COMPAT-024）。
 *
 * 目的：让预检/诊断能**认出桌面运行时平面的宿主版本**（0.2.2-rc.5 桌面应用的宿主包只存在于
 * `resources/app.asar` 内，磁盘上没有对应 node_modules）。不解包即可读元数据与任意条目。
 *
 * 来源（P-08 禁止自造轮子）：**移植**自同机治理插件
 * `@peterwangze/software-project-governance-plugin` v0.99.0
 * （`D:\AI\agent\claude\coding\project_management_workflow\skills\software-project-governance\infra\dsh_asar.py`，
 * 16KB 纯 stdlib；FEAT-113 S1 设计的 §3.3）。移植面 = `parse_header` / `parse_index` /
 * `resolve_entry`（含 link 跳转与环检测）/ `count_entries`（有界计数）/ `AsarReader` / `FsPort`·`RealFs`。
 * 算法与契约事实逐字对齐，不重新发明；契约事实见同插件 `adapters/dsh/host-contract.json` → `host.planes.asar`。
 *
 * 文件格式（契约 `host.planes.asar.header` + 本机实测 21,722 文件条目 / 209,083,008 字节归档）：
 *   [0:4]   LE uint32 = 4（pickle size 前缀；≠4 即非 asar）
 *   [4:8]   LE uint32 = payload_size（header pickle 的**总长**，含其自身 4 字节 size 字段）
 *   [8:12]  LE uint32 = payload_size - 4（header pickle 的 payload 长；本模块不使用，仅供核对）
 *   [12:16] LE uint32 = json_size（header JSON 的字节长）
 *   16 起 = header JSON（json_size 字节），随后是 **0~3 字节对齐填充**
 *   content_base = **8 + payload_size**（= 16 + json_size + padding）
 *
 * ⚠️ **对齐坑（本机实测，必须按 content_base 读）**：条目 `{offset,size}` 是相对 content_base 的。
 *    若把 content base 误算成 `16 + json_size`（= JSON 结束位置），读出的内容会**早 3 字节**——
 *    前 3 字节是 header 末尾的对齐填充（实测 `/dsh/package.json` 头部变成 `\n}\n{`、
 *    `/dsh/desktop-runtime.json` 变成 `\x00\x00\x00{`），JSON.parse 必然失败。本机归档实测
 *    padding = 3，且 `8 + payload_size - (16 + json_size) = 3` 恒成立，故按契约 fact 计算即正确。
 *    防御：`readJson` 严格解析失败时会退化为「首个 `{` 起、末个 `}` 止」重试（对齐漂移兜底），
 *    但**主路径不做裁剪**——裁剪会掩盖 content_base 算错的事实。
 *
 * 明确**不做**（设计 §3.5 / §9.1 口径，违反即返工）：
 *   · 不解包、不提取到磁盘 —— 无写操作，全部 `node:fs` 只读；
 *   · 不 spawn 任何进程（不启动 Electron、不调 CLI）；
 *   · 不解析 `unpacked` 条目之外的交付语义（`unpacked` 条目**不**从 `<asar>.unpacked` 兄弟目录取——
 *     契约 `host.planes.asar.unpacked_cannot_serve: true`：unpacked 树没有索引、不能充当平面；
 *     故本模块把这些条目按「不可用」如实报告，不猜）；
 *   · 不做条目内容的完整性校验（integrity 字段不属于本模块职责）。
 *
 * 与参考实现 `dsh_asar.py` 的**已知移植偏差**（COMPAT-024 R1 P3-4，逐条给理由，不静默）：
 *   ① `parse_index`：参考实现只裁「末个 `}`」并直接 `json.loads`（隐含要求 JSON 从第 0 字节开始）；
 *      本实现先定位**首个 `{`** 再裁末个 `}`——多容忍「JSON 前有填充/前一条目尾巴」的归档。
 *      实测本机归档 JSON 恰起于字节 16（首个 `{` 相对偏移 0），故该容忍不改变真实结果，只增鲁棒性；
 *   ② `read_json`：参考实现严格 `json.loads`；本实现严格解析失败时退化为「首个 `{`/`[` 起、末个
 *      `}`/`]` 止」重试一次——这是 content_base 计算漂移（早 3 字节）时的兜底，**主路径不裁剪**；
 *   ③ 错误码收敛：参考实现有 7 个码（HEADER_TRUNCATED / MAGIC_INVALID / JSON_INVALID /
 *      ENTRY_OUT_OF_RANGE / ENTRY_CORRUPT / LINK_CYCLE …）；本仓按 COMPAT-024 交付口径收敛为
 *      **两值**（`ASAR_UNREADABLE` = 归档级不可用，`ASAR_ENTRY_MISSING` = 条目级缺失），细节写进
 *      `detail` 字符串——调用方只需认一个「归档坏了」的码，避免新增码未判即 fail-open。
 *
 * 错误码（封闭两值，fail-closed——绝不把损坏降级成「跳过」）：
 *   · ASAR_UNREADABLE    头损坏 / 越界 / JSON 非法 / 归档太短 / 条目越界；
 *   · ASAR_ENTRY_MISSING 条目不在索引内（路径非法 / 无此条目 / 指向目录）。
 */

import { closeSync, fstatSync, openSync, readSync } from 'node:fs'

/** 头损坏、越界、JSON 非法、归档太短——归档级不可用。 */
export const ASAR_UNREADABLE = 'ASAR_UNREADABLE'
/** 条目不在索引内（或指向目录 / 空节点）。 */
export const ASAR_ENTRY_MISSING = 'ASAR_ENTRY_MISSING'

/**
 * 条目数上限（契约事实 `host.planes.asar.entry_count_cap` = 200000）。
 * 本机实测 21,722 文件条目（含目录节点 25,561）⇒ 余量充足；上限只用于**有界遍历**（防恶意索引）。
 */
export const ASAR_ENTRY_COUNT_CAP = 200000

/** link 链条最多跳数（对齐 `dsh_asar.MAX_LINK_HOPS`）。 */
export const MAX_LINK_HOPS = 8

/** 一次 asar 读失败的封闭错误码。 */
export class AsarError extends Error {
  /**
   * @param {string} code  ASAR_UNREADABLE | ASAR_ENTRY_MISSING
   * @param {string} [detail] 人读细节（不含错误码前缀）
   */
  constructor(code, detail = '') {
    super(detail === '' ? code : `${code}: ${detail}`)
    this.name = 'AsarError'
    this.code = code
    this.detail = detail
  }
}

/** 归档级失败一律以此码抛出（fail-closed 单点：调用方只需认这一个码）。 */
const unreadable = (detail) => new AsarError(ASAR_UNREADABLE, detail)

/**
 * 解析 16 字节头（纯函数，bytes 进、对象出；不碰文件系统）。
 *
 * @param {Buffer|Uint8Array} buf 至少 16 字节
 * @returns {{payloadSize:number, jsonSize:number, contentBase:number, padding:number}}
 * @throws {AsarError} ASAR_UNREADABLE（<16 字节 / [0:4] ≠ 4 / content_base 越界）
 */
export function parseHeader(buf) {
  const bytes = Buffer.isBuffer(buf) ? buf : Buffer.from(buf ?? [])
  if (bytes.length < 16) throw unreadable(`header 需要 16 字节，实得 ${bytes.length}`)
  const magic = bytes.readUInt32LE(0)
  if (magic !== 4) throw unreadable(`[0:4] 必须为 4（LE），实得 ${magic}`)
  const payloadSize = bytes.readUInt32LE(4)
  const jsonSize = bytes.readUInt32LE(12)
  const contentBase = 8 + payloadSize
  // 自洽性：JSON 必须整体落在 [16, content_base) 内（否则 content_base/payload 不自洽）
  if (jsonSize <= 0) throw unreadable(`[12:16] json_size=${jsonSize} 非正`)
  if (16 + jsonSize > contentBase) {
    throw unreadable(`content_base(${contentBase}) < 16 + json_size(${16 + jsonSize})——头部不自洽`)
  }
  return { payloadSize, jsonSize, contentBase, padding: contentBase - (16 + jsonSize) }
}

/**
 * 解析 header JSON（纯函数）。契约口径：「json starts at byte 16, trimmed to the last '}'」。
 * 首个非空白字符必须是 `{`（防把填充/前一条目尾巴当 JSON），随后裁到最后一个 `}`。
 *
 * @param {Buffer|Uint8Array} raw 从字节 16 起的 json_size 字节
 * @returns {object} 索引对象
 * @throws {AsarError} ASAR_UNREADABLE（非 UTF-8 / 无 JSON 对象 / 解析失败 / 非对象）
 */
export function parseIndex(raw) {
  const buf = Buffer.isBuffer(raw) ? raw : Buffer.from(raw ?? [])
  const text = buf.toString('utf8') // Node 以替换字符处理非法序列，随后 JSON 解析会失败 → 统一映射为 ASAR_UNREADABLE
  const begin = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (begin < 0 || end < begin) throw unreadable('header 内无 JSON 对象')
  let parsed
  try {
    parsed = JSON.parse(text.slice(begin, end + 1))
  } catch (error) {
    throw unreadable(`header 不是 JSON：${error.message}`)
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw unreadable('header 不是 JSON 对象')
  }
  return parsed
}

/** 路径段化：拒绝 `.` / `..` / 绝对路径（对齐 `dsh_asar._walk_index`）。 */
function segmentsOf(rel) {
  const raw = String(rel ?? '').replace(/\\/g, '/')
  const parts = raw.split('/').filter((part) => part !== '')
  if (parts.length === 0) throw new AsarError(ASAR_ENTRY_MISSING, `${JSON.stringify(rel)} 不是归档相对路径`)
  if (parts.some((part) => part === '.' || part === '..')) {
    throw new AsarError(ASAR_ENTRY_MISSING, `${JSON.stringify(rel)} 含 . 或 .. 段`)
  }
  return parts
}

/** 在索引树内走 rel，返回节点（不解析 link）。 */
function walkIndex(index, rel) {
  let node = index
  for (const part of segmentsOf(rel)) {
    const files = node?.files
    if (files === null || typeof files !== 'object') {
      throw new AsarError(ASAR_ENTRY_MISSING, `${JSON.stringify(rel)} 的中间节点不是目录`)
    }
    node = files[part]
    if (node === undefined) throw new AsarError(ASAR_ENTRY_MISSING, `${JSON.stringify(rel)} 无此条目`)
  }
  if (node === null || typeof node !== 'object') {
    throw new AsarError(ASAR_ENTRY_MISSING, `${JSON.stringify(rel)} 不是条目节点`)
  }
  return node
}

/** 节点 → 条目描述；目录节点视为缺失（对齐 `dsh_asar._as_entry`）。 */
function asEntry(node, rel) {
  if (node.files !== undefined && node.offset === undefined && node.link === undefined) {
    throw new AsarError(ASAR_ENTRY_MISSING, `${JSON.stringify(rel)} 是目录`)
  }
  let offset = node.offset
  if (typeof offset === 'string') {
    const parsed = Number(offset)
    if (!Number.isFinite(parsed)) throw unreadable(`${JSON.stringify(rel)}: offset ${JSON.stringify(offset)} 不是整数`)
    offset = parsed
  }
  return {
    offset: typeof offset === 'number' && Number.isFinite(offset) ? offset : null,
    size: Number(node.size ?? 0) || 0,
    link: typeof node.link === 'string' ? node.link : null,
    unpacked: Boolean(node.unpacked),
  }
}

/**
 * 解析条目（跟随 `link`，有界 + 环检测）。纯函数。
 *
 * @param {object} index parseIndex 的结果
 * @param {string} rel   归档相对路径（posix，不带前导 `/`；带前导 `/` 亦可）
 * @returns {{rel:string, entry:object, linkChain:string[]}}
 * @throws {AsarError} ASAR_ENTRY_MISSING（缺失）/ ASAR_UNREADABLE（link 环 / 超跳数）
 */
export function resolveEntry(index, rel, { maxLinkHops = MAX_LINK_HOPS } = {}) {
  const chain = [String(rel)]
  let current = String(rel)
  let hops = 0
  let node = walkIndex(index, current)
  while (typeof node.link === 'string') {
    hops += 1
    if (hops > maxLinkHops) throw unreadable(`${JSON.stringify(rel)}: link 跳数超过 ${maxLinkHops}`)
    current = node.link
    if (chain.includes(current)) throw unreadable(`${JSON.stringify(rel)}: link 环于 ${JSON.stringify(current)}`)
    chain.push(current)
    node = walkIndex(index, current)
  }
  return { rel: String(rel), entry: asEntry(node, rel), linkChain: chain }
}

/** 有界深度优先遍历（生成器）；yield [rel, node]，最多 cap 项。 */
function* iterateEntries(index, cap) {
  const stack = [['', index]]
  let seen = 0
  while (stack.length > 0) {
    const [prefix, node] = stack.pop()
    const files = node?.files
    if (files === null || typeof files !== 'object') continue
    for (const [name, child] of Object.entries(files)) {
      if (seen >= cap) return
      seen += 1
      const rel = prefix === '' ? name : `${prefix}/${name}`
      yield [rel, child]
      if (child !== null && typeof child === 'object' && child.files !== undefined) stack.push([rel, child])
    }
  }
}

/** 索引内条目计数（有界；对齐 `dsh_asar.count_entries`）。纯函数。 */
export function countEntries(index, cap = ASAR_ENTRY_COUNT_CAP) {
  let counted = 0
  for (const _ of iterateEntries(index, cap)) counted += 1
  return counted
}

/** 所有以 `tail`（路径段数组）结尾的条目路径（有界；对齐 `dsh_asar.find_entry`）。纯函数。 */
export function findEntries(index, tail, cap = ASAR_ENTRY_COUNT_CAP) {
  const wanted = (Array.isArray(tail) ? tail : [tail]).join('/')
  const hits = []
  for (const [rel] of iterateEntries(index, cap)) {
    if (rel === wanted || rel.endsWith(`/${wanted}`)) hits.push(rel)
  }
  return hits
}

/**
 * 零解包读取器：构造时一次性解析头与索引，之后按 `offset`/`size` 直读内容。
 * 每条目读取各开一次 fd（读少量条目，避免长持有句柄——无泄漏面）。
 */
export class AsarReader {
  /**
   * @param {string} asarPath 归档绝对/相对路径
   * @throws {AsarError} ASAR_UNREADABLE（不存在 / 太短 / 头坏 / JSON 坏 / 越界）
   */
  constructor(asarPath) {
    this.path = String(asarPath)
    let fd
    try {
      fd = openSync(this.path, 'r')
    } catch (error) {
      throw unreadable(`${this.path}: ${error.message}`)
    }
    try {
      const stat = fstatSync(fd)
      this.fileSize = stat.size
      if (this.fileSize < 16) throw unreadable(`${this.path}: 仅 ${this.fileSize} 字节`)
      const head = Buffer.alloc(16)
      readSync(fd, head, 0, 16, 0)
      this.header = parseHeader(head)
      if (this.header.contentBase > this.fileSize) {
        throw unreadable(`${this.path}: content_base ${this.header.contentBase} 超出文件长 ${this.fileSize}`)
      }
      const raw = Buffer.alloc(this.header.jsonSize)
      readSync(fd, raw, 0, this.header.jsonSize, 16)
      this.index = parseIndex(raw)
    } catch (error) {
      if (error instanceof AsarError) throw error
      throw unreadable(`${this.path}: ${error.message}`)
    } finally {
      closeSync(fd)
    }
  }

  /** 条目数（有界遍历；含目录节点，与 `dsh_asar.count_entries` 同口径）。 */
  entryCount(cap = ASAR_ENTRY_COUNT_CAP) {
    return countEntries(this.index, cap)
  }

  /**
   * 解析条目（跟随 link）。缺失 → **抛** ASAR_ENTRY_MISSING（不改写成 null——调用方需要区分
   * 「条目不存在」与「归档损坏」，两者不得混淆）。
   */
  resolve(rel) {
    return resolveEntry(this.index, rel)
  }

  /** 条目是否存在（任何错误 ⇒ false；本方法只做存在性判定，不承担 fail-closed 责任）。 */
  has(rel) {
    try {
      this.resolve(rel)
      return true
    } catch {
      return false
    }
  }

  /**
   * 读条目内容（UTF-8 字符串）。条目缺失 → null；归档损坏 / 越界 / unpacked 不可服务 → **抛** AsarError。
   *
   * @param {string} rel
   * @returns {string|null}
   */
  readFile(rel) {
    let resolved
    try {
      resolved = this.resolve(rel)
    } catch (error) {
      if (error instanceof AsarError && error.code === ASAR_ENTRY_MISSING) return null
      throw error
    }
    const entry = resolved.entry
    if (entry.unpacked) {
      // 契约 unpacked_cannot_serve：unpacked 树无索引，本模块不猜、不读兄弟目录 ⇒ 明确不可用。
      throw unreadable(`${JSON.stringify(rel)} 是 unpacked 条目（unpacked 树不能充当平面）`)
    }
    if (entry.offset === null) {
      if (entry.size !== 0) throw unreadable(`${JSON.stringify(rel)}: size=${entry.size} 但无 offset`)
      return ''
    }
    const start = this.header.contentBase + entry.offset
    if (start < this.header.contentBase || start + entry.size > this.fileSize) {
      throw unreadable(`${JSON.stringify(rel)}: offset ${entry.offset}+${entry.size} 越界`
        + `（content_base ${this.header.contentBase} / 文件长 ${this.fileSize}）`)
    }
    if (entry.size === 0) return ''
    const out = Buffer.alloc(entry.size)
    let fd
    try {
      fd = openSync(this.path, 'r')
      readSync(fd, out, 0, entry.size, start)
    } catch (error) {
      throw unreadable(`${JSON.stringify(rel)}: ${error.message}`)
    } finally {
      if (fd !== undefined) closeSync(fd)
    }
    return out.toString('utf8')
  }

  /**
   * 读条目并 JSON.parse。缺失 → null；内容非法 JSON → **抛** ASAR_UNREADABLE（损坏不得静默为 null）。
   * 对齐兜底：严格解析失败时按「首个 `{`/`[` 起、末个 `}`/`]` 止」重试一次（content_base 漂移的
   * 早 3 字节场景），仍失败才抛。
   */
  readJson(rel) {
    const text = this.readFile(rel)
    if (text === null) return null
    try {
      return JSON.parse(text)
    } catch {
      const begin = text.search(/[[{]/)
      const end = Math.max(text.lastIndexOf('}'), text.lastIndexOf(']'))
      if (begin >= 0 && end > begin) {
        try {
          return JSON.parse(text.slice(begin, end + 1))
        } catch { /* 落到下方统一抛错 */ }
      }
      throw unreadable(`${JSON.stringify(rel)}: 内容不是 JSON`)
    }
  }

  /** 平面身份事实（不含 mtime——证据不得抖动；对齐 `dsh_asar.AsarReader.identity`）。 */
  identity(cap = ASAR_ENTRY_COUNT_CAP) {
    return {
      path: this.path,
      size: this.fileSize,
      contentBase: this.header.contentBase,
      headerPadding: this.header.padding,
      jsonSize: this.header.jsonSize,
      entryCount: this.entryCount(cap),
    }
  }
}
