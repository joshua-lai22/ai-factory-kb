# Hybrid AI Factory 知識庫

這個網站整理企業 AI Factory 從需求到落地的規劃方法，內容來自台灣地區實際規劃的經驗，全部去識別化。順序依顧問流程由上而下：先看 workload 與模型，再決定算力、網路、儲存、電力、散熱與軟體。

!!! note "這不是原廠官方文件"
    本站是個人經驗整理的草稿。產品規格、料號與支援範圍會更新，實際配置請以 Lenovo Press 官方文件與原廠確認為準。

## 從哪裡開始

- **第一次接觸。** 從[什麼是 Hybrid AI 289](289/overview.md) 開始，再看 [Use case 與 AI workload](289/workload.md)。
- **想知道要買多大。** 直接用[模型選擇與 LLM sizing](289/llm-sizing.md) 裡的 GPU Sizer 試算。
- **要跟機房談。** 看[電力與機櫃](289/power-rack.md)與[散熱](289/cooling.md)，裡面有 PDU Sizer。
- **想看整體長什麼樣子。** 看[匿名參考架構](289/reference-architectures.md)。

## 章節

第一階段以 Lenovo Hybrid AI 289（每節點 2 顆 CPU、8 顆 GPU、9 個網路介面）的 800G 版本為範圍。

| 章節 | 主題 | 回答什麼問題 |
|---:|---|---|
| 0 | [什麼是 Hybrid AI 289](289/overview.md) | 289 是什麼，什麼時候才需要它 |
| 1 | [Use case 與 AI workload](289/workload.md) | 要做什麼、多少人用 |
| 2 | [模型選擇與 LLM sizing](289/llm-sizing.md) | 這個模型需要多少 GPU 記憶體 |
| 3 | [算力：289 節點](289/compute.md) | 幾台、哪種 GPU、還要哪些伺服器 |
| 4 | [網路](289/network.md) | 三張網路怎麼接、用什麼收發器與光纖 |
| 5 | [儲存](289/storage.md) | 模型與資料放哪裡、KV cache 怎麼分層 |
| 6 | [電力與機櫃](289/power-rack.md) | 一櫃幾台、什麼 PDU、機櫃多深 |
| 7 | [散熱](289/cooling.md) | 需要多少冷量、什麼時候要水冷 |
| 8 | [軟體平台](289/software.md) | 開源、Red Hat 還是 NVIDIA AI Enterprise |
| 9 | [由小到大的擴展路徑](289/scaling.md) | 一開始要留什麼，之後怎麼加 |
| 10 | [匿名參考架構](289/reference-architectures.md) | 小、中、大三種典型架構 |
| 11 | [常見問題](289/faq.md) | 各章的常見問題集中查詢 |

## 互動工具

| 工具 | 用途 | 位置 |
|---|---|---|
| GPU Sizer | 估算模型的 GPU 記憶體與速度，支援推論、微調與多模型 | [模型選擇與 LLM sizing](289/llm-sizing.md#sizer) |
| PDU Sizer | 估算機櫃的電力、PDU、散熱與重量 | [電力與機櫃](289/power-rack.md#pdu) |
| E-W 用料試算 | 依節點數計算收發器、光纖與 cage 用量 | [網路](289/network.md#scale) |

## 每一頁怎麼讀

每個章節都用同一個順序寫：客戶常問的問題、設計原則、經驗法則、範例或案例、延伸閱讀。

所有內容目前都是第一版草稿，會逐章修訂。
