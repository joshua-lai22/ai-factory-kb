# 什麼是 Hybrid AI 289

Lenovo Hybrid AI 289 是 Lenovo 依照 NVIDIA Enterprise Reference Architecture 驗證過的 AI Factory 架構。名字裡的三個數字是每個節點的組成：2 顆 CPU、8 顆 GPU、9 個網路介面。它是 Hybrid AI 平台裡規格最高的一級，用在模型訓練、微調，以及大型模型的推論。

適用範圍：本站只談 800G 版本，也就是 ThinkSystem SR680a V4 搭配 NVIDIA HGX B300。

## 客戶常問的問題

- [289 跟 221、285 差在哪裡？](#family)
- [我們主要做推論，需要用到 289 嗎？](#when)
- [最小可以從幾台開始，最大可以到多大？](#scale)
- [規劃一座 AI Factory 要看哪些面向？](#layers)

## Hybrid AI 平台家族 { #family }

三個平台用同一套命名規則，數字越大，單一節點的 GPU 與網路越多。

| 平台 | 每節點 CPU / GPU / 網路介面 | 主機 | 定位 |
|---|---|---|---|
| Hybrid AI 221 | 2 / 2 / 1 | ThinkSystem SR650a V4 | 單機推論、RAG、入門 |
| Hybrid AI 285 | 2 / 8 / 5 | ThinkSystem SR675 V3 | 中大型推論、中小型微調 |
| Hybrid AI 289 | 2 / 8 / 9 | ThinkSystem SR680a V4（800G 版） | 訓練、微調、大型模型推論 |

285 與 289 都是 8 顆 GPU，差別在 GPU 的型式與網路：

- **GPU 型式。** 285 用 PCIe 介面的 GPU 卡。289 用 HGX 機板，8 顆 GPU 之間由 NVLink 全互連。
- **GPU 記憶體。** 289 的 HGX B300 每顆 288 GB，一個節點合計 2,304 GB。
- **網路。** 289 每顆 GPU 都有自己的 800G 網路介面，給跨節點的訓練使用。

289 本身有兩個版本：

| 版本 | 主機 | GPU | GPU 網路 |
|---|---|---|---|
| 289-400G | SR680a V3、SR685a V3、SR780a V3 | HGX H200 或 B200 | 每顆 GPU 400G |
| 289-800G | SR680a V4 | HGX B300 | 每顆 GPU 800G（2× 400G） |

## 什麼時候才需要 289 { #when }

不是所有 AI 專案都需要 289。Lenovo Press 的說法很直接：約 500 億參數的模型在 16-bit 精度下放得進單一顆 HGX GPU，約 5,000 億參數的模型放得進一整組 8 顆 GPU。如果主要用途是「一顆 GPU 或一個節點內的推論」，289 多出來的網路頻寬用不到，應該先看 285。

有下列情況之一，才值得走到 289：

1. **模型大到需要一整組 HGX GPU。** 1 兆參數的模型在 16-bit 精度下，就會用掉一整個 HGX B300 節點的記憶體。現在常見的大型開源模型已經到這個等級，細節見[模型選擇與 LLM sizing](llm-sizing.md)。
2. **要做跨節點的訓練或微調。** 這時每顆 GPU 的 800G E-W 網路才派得上用場，見[網路](network.md)。
3. **併發多、context 長。** KV cache 會隨併發數與 context 長度成長，需要記憶體餘裕。
4. **模型要橫跨 8 顆 GPU。** HGX 機板上的 8 顆 GPU 是 NVLink 全互連，模型拆到 8 顆 GPU 上不會打折。PCIe GPU 用 NVLink bridge 只能 4 張一組，模型一旦橫跨兩組，速度會明顯下降。

## 規模：從 1 台到 1,024 顆 GPU { #scale }

289 用 Scalable Unit（SU）當擴充單位。

- 1 SU = 4 個節點 = 32 顆 GPU。
- 官方的 800G 設計點是 4 SU、8 SU、32 SU。
- 上限是 32 SU，也就是 128 個節點、1,024 顆 GPU。

台灣企業的規模通常小得多。多數案子從 1 到 2 台起步，一年內長到 1 SU，少數到 2 SU。擴充時每一層要注意什麼，見[由小到大的擴展路徑](scaling.md)。

## 規劃一座 AI Factory 的九個面向 { #layers }

本站依顧問流程由上而下安排章節。每一層的答案都是下一層的輸入。

| 順序 | 面向 | 要決定什麼 | 章節 |
|---:|---|---|---|
| 1 | Workload | 推論、RAG、agent、微調還是訓練；多少人用 | [Use case 與 AI workload](workload.md) |
| 2 | 模型 | 用哪些模型、什麼精度、多長的 context | [模型選擇與 LLM sizing](llm-sizing.md) |
| 3 | 算力 | 幾顆 GPU、幾個節點、哪些周邊伺服器 | [算力：289 節點](compute.md) |
| 4 | 網路 | E-W、N-S、OOB 怎麼接 | [網路](network.md) |
| 5 | 儲存 | 模型、資料集、checkpoint 放哪裡 | [儲存](storage.md) |
| 6 | 電力與機櫃 | 每櫃幾台、什麼 PDU、機櫃多深 | [電力與機櫃](power-rack.md) |
| 7 | 散熱 | 氣冷夠不夠、需要多少冷量 | [散熱](cooling.md) |
| 8 | 軟體 | 開源、Red Hat 還是 NVIDIA AI Enterprise | [軟體平台](software.md) |
| 9 | 擴展 | 一開始要留什麼，之後怎麼加 | [由小到大的擴展路徑](scaling.md) |

## 經驗法則

- **先談 workload，再談機型。** 直接從「要買幾台 B300」開始談，最後常常買錯大小。
- **推論為主、模型在 500 GB 以內，先評估 285。** 需要一整組 HGX GPU 的記憶體或跨節點訓練，才上 289。
- **289 最常卡關的不是預算，是機房。** 一台 SR680a V4 最高約 15.7 kW、約 125 kg。電力、散熱與承重要在下單前確認，見[電力與機櫃](power-rack.md)與[散熱](cooling.md)。
- **第一次採購就把擴充路徑想好。** 交換器台數、機櫃位置、供電迴路這幾件事，之後很難改。

## 延伸閱讀

- [Lenovo Hybrid AI 289 Platform Guide（LP2286）](https://lenovopress.lenovo.com/lp2286-lenovo-hybrid-ai-289-platform-guide)：289 的官方架構、元件與規模。
- [Lenovo Hybrid AI 285 Platform Guide（LP2181）](https://lenovopress.lenovo.com/lp2181-lenovo-hybrid-ai-285)：推論為主時的對照選擇。
- [Lenovo Press：Hybrid AI Factory 文件總覽](https://lenovopress.lenovo.com/servers/hybrid-ai-factory)：221、285、289 與軟體平台的所有文件。
