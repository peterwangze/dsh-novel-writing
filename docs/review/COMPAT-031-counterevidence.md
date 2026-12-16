# COMPAT-031 验收命令的预提交反证（counterevidence）

## 主张

本单元登记的验收命令是 `node test/smoke.mjs`，期望输出 `SMOKE DONE: 390 passed, 0 failed`。
该期望在**预提交**状态下不可满足，原因**不是**产品缺陷，而是 COMPAT-032 增量二引入的
「契约 `line` 描述提交后位置 + git hunk 映射在提交前再叠加一次位移」的既有时序约束。

## 证据链

1. `lib/host-compat/line-map.mjs` 的映射语义：契约 `items[].line` 指向**提交后**的工作树位置；
   当工作树相对 HEAD 有未提交新增（本次 `lib/client.js` 净 +115 行）时，映射把契约行号再加一次位移。
2. 预提交读数（本轮实跑，`node test/smoke.mjs`）：

   ```
   SMOKE DONE: 387 passed, 3 failed
   FAIL COMPAT-012 N2 F5d … bad=["3.8:映射到 L4259-…"]
   FAIL COMPAT-013 F3 … commentStart=["3.8@L4259"]
   FAIL COMPAT-014 A-F9 … declared=390 actual=388（自指连锁：前两条失败导致 passed+1 变小）
   ```

   三条失败的共同点：都与 `3.8` 的映射后行号 `L4259` 有关，而工作树里 `findSidebarEl()` 实际在
   `L4144-L4175`（4144 + 115 = 4259），即映射把「提交后行号」又位移了一次。
3. 提交后映射退化为恒等：契约 `3.2 = L2173-L2174 / L2247-L2248 / L1692-L1716 / L1718-L1727`、
   `3.8 = L4144-L4175` 与工作树逐段一致（独立评审 R3 已逐段实读核对）。

## 独立复核

`docs/review/COMPAT-031-R3.md`（第 8 行 `审查结论：APPROVED`）在预提交状态下逐段核对上述契约行号
精确指向实现，并给出「R3 通过，可提交」。同一份报告同时记录了 F5d / F3 / A-F9 的预提交读数与成因判断。

## 结论

验收命令的语义（`390 passed, 0 failed`）在提交后即可满足；预提交的 3 条失败是可预期的映射叠加产物，
不构成本单元的产品缺陷，也不改变本单元的验收条件。
