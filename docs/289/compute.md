# 算力：289 節點

Sizing 算出需要多少 GPU 記憶體之後，下一步是換算成節點，並決定節點以外還需要哪些伺服器。這一章說明一台 SR680a V4 的組成、GPU 的選擇，以及管理叢集用的 service node。

## 客戶常問的問題

- [一台 289 節點裡面有什麼？](#node)
- [B200 還是 B300？](#gpu)
- [Sizing 的結果怎麼換算成台數？](#count)
- [除了 GPU 主機，還要買什麼伺服器？](#service)

## SR680a V4 節點的組成 { #node }

| 項目 | 規格 |
|---|---|
| 機箱 | 8U，氣冷 |
| CPU | 2 × Intel Xeon 6767P，64 核心，2.4 GHz |
| 系統記憶體 | 2 TB（32 × 64 GB DDR5 6400 MHz），所有插槽插滿 |
| GPU | NVIDIA HGX B300，8 顆，每顆 288 GB，合計 2,304 GB |
| GPU 之間的互連 | NVLink，8 顆全互連 |
| E-W 網路 | 8 個 ConnectX-8，內建在 HGX 機板上，每個 OSFP cage 800G |
| N-S 網路 | slot 2：標準為 BlueField-3 B3240 DPU，精簡做法為 100G 網卡 |
| 本機儲存 | 2 × 960 GB M.2（RAID 1，作業系統）加 4 × 3.84 TB E3.S（資料） |
| 電源 | 8 × 3200 W |
| I/O 位置 | 全部在機身前方 |
| 重量與深度 | 約 125 kg，機身深 924 mm |

三件事值得特別留意：

- **E-W 網卡不用另外買。** 8 個 ConnectX-8 已經在 HGX B300 機板上，對應 slot 9 到 16。要買的是收發器與光纖，見[網路](network.md#parts)。
- **所有接線都在前方。** 網路線在冷通道，電源線在熱通道。這會影響機櫃深度與理線方式，見[電力與機櫃](power-rack.md#rack)。
- **重量是一般 2U 伺服器的三到四倍。** 上架需要升降設備。

## GPU 的選擇 { #gpu }

| GPU | 每顆記憶體 | 8 顆合計 | 平台 |
|---|---:|---:|---|
| HGX H200 | 141 GB | 1,128 GB | 289-400G |
| HGX B200 | 180 GB | 1,440 GB | 289-400G |
| HGX B300 | 288 GB | 2,304 GB | 289-800G（僅 SR680a V4） |

- **多數 AI workload 選 B300。** 每顆記憶體從 B200 的 180 GB 增加到 288 GB，並針對 FP4 運算最佳化，特別適合大型模型的推論與微調。
- **B200 仍有適用的場合。** 需要雙精度（FP64）運算的模擬與 HPC workload，B200 可能還是比較合適。
- **記憶體是最直接的差別。** 以 Kimi K3 為例，8 顆 H200 放不下，8 顆 B300 可以，見[sizing 範例](llm-sizing.md#kimi)。

## 把 sizing 結果換算成節點數 { #count }

1. **先看一個模型放不放得進一個節點。** 一個 B300 節點可用約 2,074 GB（2,304 GB 的 90%）。放得進去就以節點為單位規劃。
2. **再看需要幾份副本。** 併發與吞吐不夠時，加節點跑第二份。高可用也是靠副本。
3. **加上其他模型。** Embedding、reranker、小型模型可以共用節點，也可以放在另一台較小的機器上。
4. **最後才考慮跨節點。** 只有微調、訓練，或模型真的大到單一節點放不下時，才需要把一個工作拆到多個節點，這時必須有 E-W 網路。

系統記憶體依官方建議配滿 2 TB。純推論的環境可以考慮略低的配置，但實務上多數案子直接照標準配。

## Service node：管理叢集的伺服器 { #service }

超過兩個 GPU 節點時，需要額外的伺服器來管理叢集。Lenovo Press 的標準設計用 ThinkSystem SR655 V3，角色如下：

| 角色 | 數量 | 用途 | 什麼時候可以省 |
|---|---:|---|---|
| Management node | 2 | NVIDIA Base Command Manager，負責佈建與監控 | 走 Red Hat OpenShift 時可省 |
| Scheduling node | 3 | Kubernetes control plane，三台才有備援與 quorum | 不建議省 |
| Slurm node | 2 | 傳統 HPC 與訓練排程 | 只用 Kubernetes 時可省 |
| Login node | 1 | 使用者登入與管理入口 | 小規模可合併 |
| NetQ node | 1 | 網路監控 | 小規模可視需求 |

標準規格是單顆 AMD EPYC 9335（32 核心）、12 × 32 GB 記憶體、2 × 960 GB M.2 與 2 × 3.84 TB NVMe。

台灣 1 到 2 SU 的規模，通常會精簡：

- **走 Red Hat OpenShift。** 只需要 3 個 control plane 節點，不需要 Base Command Manager。
- **Control plane 放在既有的虛擬化平台上。** 客戶多半已經有 VMware 或其他虛擬化環境，三台 VM 就能擔任 control plane，不必另外買實體機。
- **走 Ubuntu 加 Base Command Manager。** 1 到 2 台 head node，加 3 個 control plane 節點。
- **Service node 不需要 800G。** 接在 N-S 的 100G 網路上就夠，見[網路](network.md#ns)。

## 經驗法則

- **Control plane 不要做成單點。** 三個節點是底線。省成一台，整個叢集的可用性就取決於那一台。
- **台數先跟機房對過再定。** 4 台 SR680a V4 最高約 63 kW，多數機房沒辦法放在同一櫃，見[電力與機櫃](power-rack.md)。
- **本機 NVMe 夠不夠用，取決於要不要共用。** 單一節點推論用本機儲存就可以。多個節點要共用模型與資料時，就需要外接儲存，見[儲存](storage.md)。
- **軟體路線會影響 service node 的數量。** 先決定用哪一套軟體，再算要幾台，見[軟體平台](software.md)。

## 延伸閱讀

- [Lenovo Hybrid AI 289 Platform Guide（LP2286）](https://lenovopress.lenovo.com/lp2286-lenovo-hybrid-ai-289-platform-guide)：Components 一節有節點、GPU 與 service node 的完整規格。
- [ThinkSystem SR680a V4 文件](https://lenovopress.lenovo.com/servers/thinksystem-v4/sr680a-v4)：產品指南與規格。
