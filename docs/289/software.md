# 軟體平台

硬體到位之後，要有軟體把它變成可以用的 AI 服務：安裝與管理節點、排程 GPU、部署模型、監控運作。這一章說明軟體的分層、三條常見的路線，以及各自適合的情況。

## 客戶常問的問題

- [買了硬體，還要買哪些軟體？](#layers)
- [全部用開源可以嗎？](#open)
- [Red Hat 跟 NVIDIA AI Enterprise 怎麼選？](#routes)
- [軟體會影響硬體規劃嗎？](#impact)

## 軟體的六個層次 { #layers }

| 層次 | 做什麼 |
|---|---|
| 硬體管理 | 遠端開關機、韌體更新、硬體監控 |
| 作業系統 | 節點上的 Linux |
| 容器平台 | 用 Kubernetes 部署與管理工作 |
| 叢集管理 | 佈建節點、統一設定、監控整個叢集 |
| AI 工作排程 | 分配 GPU 給不同的使用者與工作 |
| AI 軟體 | 推論引擎、模型服務、開發工具 |

## 官方的兩套堆疊

Lenovo Press 的 289 文件列出兩套驗證過的組合：

| 層次 | Kubernetes 加 BCM | Red Hat |
|---|---|---|
| 硬體管理 | XClarity One | XClarity One |
| 作業系統 | Ubuntu Server | Red Hat CoreOS |
| 容器平台 | Upstream Kubernetes | Red Hat OpenShift |
| AI 工作排程 | Run:ai | OpenShift AI 或 Run:ai |
| 叢集管理 | NVIDIA Base Command Manager | OpenShift 管理介面 |
| AI 軟體 | NVIDIA AI Enterprise | NVIDIA AI Enterprise |

另外有 Red Hat 與 NVIDIA 的聯合方案 Red Hat AI Factory with NVIDIA，把 Red Hat AI Enterprise 與 NVIDIA AI Enterprise 合成一個以節點計價的產品。

每個節點本身都有 XClarity Controller，可以做基本的遠端管理。

## 台灣常見的三條路線 { #routes }

### 路線一：開源自組 { #open }

Ubuntu、Kubernetes、NVIDIA GPU Operator，加上 vLLM 或 SGLang 當推論引擎，直接部署開源模型。監控用 Prometheus 與 Grafana。

- **優點。** 沒有軟體授權費，元件可以自由更換，跟得上最新的模型與引擎。
- **代價。** 整合、升級與除錯都要自己來，出問題沒有單一的支援窗口。
- **適合。** 研發單位、概念驗證、已經有 Kubernetes 維運能力的團隊。

### 路線二：Red Hat

Red Hat OpenShift 當容器平台，OpenShift AI（Red Hat AI）提供模型服務、開發環境與 GPU 管理。

- **優點。** 有企業級的支援與生命週期管理，許多企業原本就在用 OpenShift，維運團隊熟悉。
- **代價。** 需要訂閱授權，版本與元件的選擇跟著 Red Hat 的節奏。
- **適合。** 正式上線的環境、需要明確支援窗口的企業。這是目前台灣正式環境最常見的選擇。

### 路線三：NVIDIA AI Enterprise

NVIDIA Base Command Manager 負責佈建，Run:ai 排程 GPU，NIM 提供包裝好的模型服務。

- **優點。** 與 NVIDIA 硬體整合最緊密，NIM 讓模型部署變得很快，是官方參考架構的預設堆疊。
- **代價。** 以 GPU 計的授權費用，需要額外的管理節點。
- **適合。** 想用 NIM 與 NVIDIA 整套工具、重視原廠最佳化的團隊。台灣目前採用的客戶相對少。

三條路線可以混搭。例如用 Red Hat OpenShift 當平台，上面跑 vLLM 與開源模型，是很常見的組合。

## 三條路線的對照

| | 開源自組 | Red Hat | NVIDIA AI Enterprise |
|---|---|---|---|
| 作業系統 | Ubuntu | RHEL、Red Hat CoreOS | Ubuntu |
| 容器平台 | Upstream Kubernetes | OpenShift | Upstream Kubernetes |
| 叢集管理 | 自行整合 | OpenShift | Base Command Manager |
| GPU 排程 | Kubernetes 原生機制或開源排程器 | OpenShift AI | Run:ai |
| 模型服務 | vLLM、SGLang | OpenShift AI 內建，或自帶 vLLM | NIM |
| 授權 | 無 | 訂閱 | 以 GPU 計 |
| 支援 | 社群 | Red Hat | NVIDIA |
| 額外的管理節點 | 3 個 control plane | 3 個 control plane | 3 個 control plane 加 BCM 節點 |

## 不管走哪條路線都會用到的元件

- **NVIDIA GPU Operator。** 在 Kubernetes 上自動安裝驅動程式與相關元件。
- **NVIDIA Network Operator。** 管理高速網卡與 RDMA 設定，有 E-W 網路時需要。
- **推論引擎。** vLLM 與 SGLang 是大型開源模型最常用的兩個，另有 TensorRT-LLM。
- **KV cache 管理。** LMCache 這類工具負責快取重用與分層，見[儲存章節](storage.md#kv)。
- **監控。** GPU 的使用率、溫度與功耗，加上模型服務的延遲與吞吐。
- **網路監控。** 有 SN5610 時，可以用 NVIDIA NetQ 觀察 E-W 網路。

## 軟體對硬體規劃的影響 { #impact }

1. **Service node 的數量。** 走 OpenShift 不需要 Base Command Manager 的管理節點；走 BCM 則要多 1 到 2 台。見[算力章節](compute.md#service)。
2. **N-S 網路與 DPU。** 要用 DPU 的多租戶與安全功能，軟體也要能支援並實際啟用，否則 DPU 只是比較貴的網卡。
3. **儲存協定。** 模型服務怎麼掛載模型、要不要用 RDMA，會影響儲存與網卡的選擇。
4. **授權年限。** 軟體訂閱的年限最好跟硬體保固對齊，一起編預算。

## 經驗法則

- **正式環境選有支援的路線，研發環境可以開源。** 同一個客戶兩種並存很常見。
- **維運人力才是真正的限制。** 選一條團隊接得住的路線，比選功能最多的重要。
- **Control plane 用客戶既有的虛擬化平台。** 三台 VM 就夠，不必另購實體機。
- **先把支援邊界講清楚。** 硬體、作業系統、容器平台、模型，各自由誰負責，寫進專案文件。
- **模型與推論引擎更新很快。** 平台選定之後，預留定期升級推論引擎的流程。

## 延伸閱讀

- [Lenovo Hybrid AI Software Platform（LP2311）](https://lenovopress.lenovo.com/lp2311-lenovo-hybrid-ai-software-platform)：各層軟體元件的官方建議。
- [Lenovo Hybrid AI 289 Platform Guide（LP2286）](https://lenovopress.lenovo.com/lp2286-lenovo-hybrid-ai-289-platform-guide)：AI Software Stack 一節。
