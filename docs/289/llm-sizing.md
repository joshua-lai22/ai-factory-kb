---
hide:
  - toc
---

# 模型選擇與 LLM sizing

Sizing 要回答一個問題：這個模型、這麼多人用、這麼長的 context，需要多少 GPU 記憶體，又能跑多快。這一章先提供可以直接操作的估算工具，再說明數字怎麼來，最後用兩個大型開源模型當範例。

本頁內容：[GPU Sizer 工具](#sizer) · [記憶體的四個組成](#memory) · [範例一：GLM-5.3 等級](#glm) · [範例二：Kimi K3](#kimi) · [微調與多模型](#modes) · [經驗法則](#rules)

## 動手試：GPU Sizer { #sizer }

工具有三種模式，對應三種最常見的討論：

- **推論。** 單一模型常駐，看權重、KV cache 與速度。
- **微調。** LoRA 或全參數微調，看訓練時多出來的記憶體。
- **多模型。** 多個模型或多個 agent 同時常駐，看加總後放不放得下。

選好模型、精度、context 長度、併發數與 GPU，右側會即時顯示記憶體組成、速度估算，以及這顆 GPU 可以裝在哪些 ThinkSystem 伺服器上。這一頁預先選好 GLM-5.2 與 HGX B300，可以直接改成其他模型與 GPU。

<div class="kb-wide"><iframe class="kb-embed" data-init='{"model":"glm-5.2","gpu":"b300"}' src="../../tools/gpu-sizer.html" title="GPU Sizer：LLM 記憶體與效能估算器"></iframe></div>

<p class="kb-embed-note">數字是依公式推估的理論值，速度採 roofline 模型，實測通常較低，正式規劃請以實機測試為準。<a href="../../tools/gpu-sizer.html" target="_blank" rel="noopener">在新分頁開啟完整工具</a>。Lenovo 官方另有 <a href="https://lenovopress.lenovo.com/llm-sizing-tool" target="_blank" rel="noopener">LLM Sizing Tool</a> 可以對照。</p>

## 客戶常問的問題

- 這個模型要幾顆 GPU？
- 量化到 FP8 或 FP4 可不可以？
- 同時 50 個人用夠不夠？
- context 開到 1M 會怎麼樣？

這四題都可以用上面的工具直接回答。下面說明背後的算法。

## 記憶體的四個組成 { #memory }

GPU 記憶體的用量由四塊加起來。

| 組成 | 怎麼算 | 由什麼決定 |
|---|---|---|
| 模型權重 | 參數量 × 每個參數的位元組數 | 模型大小與精度 |
| KV cache | 每 1K token 的用量 × context 長度 × 併發數 | 注意力架構、context、併發 |
| Activations | 推論時的暫存，通常只有幾 GB | 模型寬度 |
| 框架開銷 | 每顆 GPU 固定一筆 | 推論引擎與 GPU 數量 |

權重是最大的一塊，精度直接決定大小：

| 精度 | 每個參數 | 1,000 億參數的模型 |
|---|---|---|
| FP16、BF16 | 2 bytes | 約 200 GB |
| FP8 | 1 byte | 約 100 GB |
| FP4（NVFP4、MXFP4） | 約 0.53 byte | 約 53 GB |

另外兩個重點：

- **可用記憶體不是 100%。** vLLM、SGLang 這類引擎預設只用 GPU 記憶體的 90%。一個 SR680a V4 節點有 8 × 288 GB = 2,304 GB，實際可用約 2,074 GB。
- **KV cache 的大小跟模型架構很有關係。** 新一代模型多半採用壓縮式的注意力設計，每 1K token 的 KV 用量比舊架構小很多。工具會依每個模型的架構分別計算。

## Sizing 的輸入與輸出

| 輸入 | 說明 |
|---|---|
| 模型 | 總參數量與 active 參數量；MoE 模型兩者差很多 |
| 權重精度 | 以模型原廠釋出的精度為準 |
| Context 長度 | 實際會用到的長度，不是模型支援的上限 |
| 併發數 | 尖峰同時處理的請求數 |
| GPU 與數量 | 例如 8 × HGX B300 |

| 輸出 | 用來回答 |
|---|---|
| 記憶體合計與餘裕 | 放不放得下，還能加多少併發 |
| 單流生成速度 | 一位使用者感受到的速度 |
| 總吞吐量 | 整個節點每秒產出的 token |
| 首 token 延遲 | 送出問題後多久開始回應 |

## 範例一：GLM-5.3 等級的模型（約 7,500 億參數） { #glm }

GLM-5.3 是台灣客戶很常點名的模型。它與前一版 GLM-5.2 規模相近，都是約 7,500 億參數的 MoE 模型，支援 1M context，原廠釋出的權重是 FP8。工具目前內建的是 GLM-5.2，下表用它估算。

設定：FP8 權重、FP8 KV cache、單一節點 8 × HGX B300、32 個併發。

| 項目 | Context 32K | Context 128K |
|---|---:|---:|
| 模型權重 | 753.0 GB | 753.0 GB |
| KV cache | 47.1 GB | 188.4 GB |
| Activations | 2.0 GB | 2.0 GB |
| 框架開銷 | 20.0 GB | 20.0 GB |
| **合計** | **822.1 GB** | **963.5 GB** |
| 節點可用記憶體 | 2,074 GB | 2,074 GB |
| 剩餘 | 約 1.25 TB | 約 1.11 TB |

怎麼解讀：

- **一個節點用不到一半。** 剩下的記憶體可以承受更多併發與更長的 context，或在同一個節點再放 embedding、reranker 與第二個模型。
- **4 顆 B300 也放得下，但偏緊。** 4 × B300 可用 1,037 GB，16 個併發、32K context 時合計 788.6 GB。一個節點可以拆成兩份各用 4 顆 GPU 的副本，代價是每一份的 KV 餘裕剩約 250 GB。
- **8 顆 H200 放得下，同樣偏緊。** 8 × H200 可用 1,015 GB，合計 822.1 GB，剩不到 200 GB。
- **Context 是最敏感的變數。** 從 32K 拉到 128K，KV cache 變成 4 倍。

工具估算的速度（理論值）：32K context 時單流約 47.6 tok/s，32 個併發合計約 1,524 tok/s。

## 範例二：Kimi K3（2.8 兆參數） { #kimi }

Kimi K3 是目前公開權重中最大的模型之一：總參數 2.8 兆，每個 token 實際啟用約 1,040 億，支援 1M context。原廠釋出的權重是 MXFP4（4-bit），而且是訓練時就做好的量化，不是事後壓縮。

設定：FP4 權重、FP8 KV cache、單一節點 8 × HGX B300、32 個併發。

| 項目 | Context 32K | Context 128K |
|---|---:|---:|
| 模型權重 | 1,490 GB | 1,490 GB |
| KV cache | 14.5 GB | 58.0 GB |
| Activations | 2.3 GB | 2.3 GB |
| 框架開銷 | 20.0 GB | 20.0 GB |
| **合計** | **1,524.3 GB** | **1,567.8 GB** |
| 節點可用記憶體 | 2,074 GB | 2,074 GB |
| 剩餘 | 約 549 GB | 約 506 GB |

怎麼解讀：

- **一個 B300 節點剛好放一份。** 權重就佔了約 1.49 TB，是「一台 289 跑一個模型」的典型。
- **8 顆 H200 放不下。** 8 × H200 可用 1,015 GB，差了約 509 GB。這是 Kimi K3 需要 B300 的直接原因。
- **不要用 FP8 去估。** 2.8 兆參數用 FP8 是 2.8 TB，超過單一節點，就得把模型拆到兩個節點上。推論時應該用原廠的 4-bit 權重，讓模型留在單一節點內。
- **要更高的吞吐或高可用，加第二個節點跑第二份。** 節點之間是副本關係，不是把一個模型拆開。

工具估算的速度（理論值）：32K context 時單流約 56.6 tok/s，32 個併發合計約 1,811 tok/s。

### 兩個範例的對照

| | GLM-5.3 等級 | Kimi K3 |
|---|---|---|
| 總參數 | 約 7,500 億 | 2.8 兆 |
| 原廠權重精度 | FP8 | MXFP4 |
| 權重大小 | 約 753 GB | 約 1,490 GB |
| 8 × H200（可用 1,015 GB） | 放得下，偏緊 | 放不下 |
| 8 × B300（可用 2,074 GB） | 用不到一半 | 放得下一份 |
| 一個 B300 節點可以放 | 兩份副本，或一份加其他模型 | 一份 |

## 微調與多模型 { #modes }

**微調。** 除了權重，還要放梯度與 optimizer 的狀態，需求比推論高。LoRA 只訓練少量新增的參數，記憶體增加有限。全參數微調的需求可以到推論的數倍，常常需要多個節點，這時 E-W 網路與共用儲存就成為必要條件。工具的「微調」模式可以切換方法、LoRA rank 與 optimizer 來比較。

**多模型與多 agent。** 每個常駐的模型各佔一份權重與 KV cache，直接相加。常見的組合是一個大型主力模型，加上 embedding、reranker 與一兩個小型模型。工具的「多模型」模式可以把這些模型一個一個加進去，看合計是否放得下。

## 經驗法則 { #rules }

- **用原廠釋出的精度來估。** GLM 用 FP8，Kimi K3 用 FP4。不要自己假設可以再量化，品質與支援度都要另外驗證。
- **權重只是起點。** 不要把 GPU 記憶體塞到剛好放得下權重。併發與 context 會吃掉餘裕，工具顯示「偏緊」時就該加 GPU 或降低 context。
- **1M context 是上限，不是日常。** 用實際會用到的長度來估，再看拉長之後的變化。
- **一個模型盡量留在一個節點內。** 節點內的 8 顆 GPU 有 NVLink 全互連，跨節點則要靠網路。擴充時優先用副本。
- **KV cache 放不下時，可以分層。** 把不常用的 KV 卸載到系統記憶體或 NVMe，見[儲存章節的 KV cache 一節](storage.md#kv)。工具裡有「KV-Cache 卸載」選項可以模擬。
- **Active 參數決定速度，總參數決定記憶體。** MoE 模型每個 token 只啟用一部分參數，所以 2.8 兆參數的模型不見得比 7,500 億的慢。

## 延伸閱讀

- [Lenovo LLM Sizing Tool](https://lenovopress.lenovo.com/llm-sizing-tool)：Lenovo Press 的官方估算工具。
- [Lenovo Hybrid AI Software Platform（LP2311）](https://lenovopress.lenovo.com/lp2311-lenovo-hybrid-ai-software-platform)：軟體堆疊與 LLM sizing 的官方建議。
- [Kimi K3 模型卡](https://huggingface.co/moonshotai/Kimi-K3)：參數量、架構與釋出的權重格式。
- [Lenovo Hybrid AI 289 Platform Guide（LP2286）](https://lenovopress.lenovo.com/lp2286-lenovo-hybrid-ai-289-platform-guide)：Use Cases 一節對模型規模與平台選擇的說明。
