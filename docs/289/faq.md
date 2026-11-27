# 常見問題

這一頁把各章最常被問到的問題集中起來，每一題都連回詳細說明的章節。

## 平台選擇

??? question "289 跟 285 都是 8 顆 GPU，差在哪裡？"
    285 用 PCIe 介面的 GPU 卡。289 用 HGX 機板，8 顆 GPU 之間 NVLink 全互連，每顆 GPU 還有自己的 800G 網路介面。模型需要橫跨 8 顆 GPU，或要做跨節點訓練時，才需要 289。詳見[什麼是 Hybrid AI 289](overview.md#family)。

??? question "我們主要做推論，需要 289 嗎？"
    看模型大小。模型放得進 285 的 GPU 記憶體，就先評估 285。像 Kimi K3 這種權重約 1.5 TB 的模型，需要一整組 HGX B300。詳見[什麼時候才需要 289](overview.md#when)。

??? question "可以先買一台嗎？"
    可以。單一節點就能跑大型模型的推論，不需要 E-W 交換器。重點是第一次就把供電迴路與機櫃空間留給之後的擴充。詳見[擴展路徑](scaling.md#stages)。

## 模型與 sizing

??? question "這個模型需要幾顆 GPU？"
    用參數量乘上每個參數的位元組數得到權重大小，再加上 KV cache 與框架開銷。可以直接用[GPU Sizer](llm-sizing.md#sizer) 試算。

??? question "量化到 FP8 或 FP4 可以嗎？"
    以模型原廠釋出的精度為準。GLM-5.3 釋出的是 FP8，Kimi K3 釋出的是 4-bit。自己另外量化要重新驗證品質。詳見[sizing 的經驗法則](llm-sizing.md#rules)。

??? question "Context 開到 1M 會怎麼樣？"
    KV cache 隨 context 長度線性成長。32K 拉到 128K 就是 4 倍。用實際會用到的長度來估，不要用模型支援的上限。詳見[GLM 的範例](llm-sizing.md#glm)。

??? question "Agent 的需求為什麼比聊天大很多？"
    Agent 完成一件工作會呼叫模型很多次，每次都帶著更長的上下文，通常還有多個模型同時常駐。詳見[Agent 為什麼不一樣](workload.md#agent)。

## 算力與網路

??? question "B200 還是 B300？"
    多數 AI workload 選 B300，每顆記憶體 288 GB。需要雙精度運算的模擬與 HPC workload 才考慮 B200。詳見[GPU 的選擇](compute.md#gpu)。

??? question "除了 GPU 主機，還要買什麼伺服器？"
    至少要有 3 個 Kubernetes control plane 節點。走 Red Hat OpenShift 時，可以用既有虛擬化平台上的 VM。詳見[service node](compute.md#service)。

??? question "一個網路孔為什麼要接兩台交換器？"
    每個 800G 的 cage 其實是兩條 400G，分別接到兩個獨立的 plane。一台交換器故障，另一個 plane 仍可運作。詳見[E-W 網路](network.md#dual-plane)。

??? question "只買一兩台，需要 E-W 交換器嗎？"
    單一節點不需要。兩台以上只跑推論也可以先不建。要做跨節點的訓練或微調時才需要。詳見[網路章節的常見問題](network.md#faq)。

??? question "一定要用 DPU 嗎？"
    沒有多租戶需求時，可以用 100G 網卡取代，接獨立的 100GbE 交換器。詳見[N-S 網路](network.md#ns)。

??? question "既有的 H200 或 B200 節點，可以跟 B300 接在同一組交換器嗎？"
    可以。交換器、交換器端收發器與光纖都能共用，伺服器端的收發器不同。詳見[400G 與 800G 混用](network.md#mixed)。

## 儲存

??? question "節點裡有 NVMe，還需要外接儲存嗎？"
    單一節點推論不需要。多個節點要共用模型與資料，或要保護微調成果時就需要。詳見[儲存的三種做法](storage.md#options)。

??? question "KV cache 跟儲存有什麼關係？"
    KV cache 可以從 GPU 記憶體分層卸載到系統記憶體、NVMe 與共用儲存，釋放 GPU 記憶體並重用相同的前綴。詳見[KV cache 與儲存](storage.md#kv)。

## 電力、機櫃與散熱

??? question "一台要多少電？"
    8 × HGX B300 的組態，規劃用的最大值是 15,725 W。詳見[一台的用電](power-rack.md#power)。

??? question "一個機櫃可以放幾台？"
    空間上最多 4 台，約 63 kW。多數既有機房每櫃放 2 台，約 31.5 kW。詳見[一個機櫃放幾台](power-rack.md#per-rack)。

??? question "A、B 兩路電可以完全互相備援嗎？"
    不行。8 顆電源是 N+1 備援。整路斷電時剩下的 4 顆不足以供應滿載，GPU 會降速。詳見[電源備援](power-rack.md#redundancy)。

??? question "機櫃要多深？"
    建議 1200 mm。機身深 924 mm，前方要留光纖的空間，後方要放電源線與 PDU。詳見[機櫃的機構要求](power-rack.md#rack)。

??? question "氣冷撐得住嗎？"
    可以，但機房要配合：冷熱通道封閉、盲板、足夠的冷量送到機櫃前方。詳見[氣冷的條件](cooling.md#air)。

??? question "什麼時候要考慮水冷？"
    氣冷能力不夠又無法分櫃、新建機房，或預期密度會持續提高時。詳見[什麼時候評估水冷](cooling.md#liquid)。

## 軟體

??? question "全部用開源可以嗎？"
    可以，代價是整合與維運要自己來。研發與概念驗證環境很常這樣做。詳見[開源自組](software.md#open)。

??? question "Red Hat 跟 NVIDIA AI Enterprise 怎麼選？"
    正式環境需要明確支援窗口時，台灣多數客戶選 Red Hat。想用 NIM 與 NVIDIA 整套工具時選 NVIDIA AI Enterprise。詳見[三條路線](software.md#routes)。
