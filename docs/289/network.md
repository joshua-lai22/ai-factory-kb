# 網路：四張網路怎麼分工、怎麼接

一座 289 AI Factory 有三張實體網路：GPU 之間的 E-W、對外與對儲存的 N-S、帶外管理的 OOB。in-band 管理走在 N-S 上。這一章說明每一張網路用什麼交換器、什麼收發器、什麼線，以及從 1 台長到 16 台時要準備什麼。

適用範圍：ThinkSystem SR680a V4、NVIDIA HGX B300、NVIDIA SN5610，只談 800G 版本。

## 客戶最常問的五件事

- [一台 GPU 伺服器為什麼有這麼多網路孔？](#overview)
- [一個網路孔為什麼要接兩台交換器？](#dual-plane)
- [收發器跟光纖要買哪一種？機房現有的線能用嗎？](#parts)
- [先買幾台，之後加台要補什麼？](#scale)
- [對外跟對儲存的網路，一定要用 DPU 嗎？](#ns)

## 四張網路總覽 { #overview }

289 的名字就是答案：每個節點 2 顆 CPU、8 顆 GPU、9 個網路介面。8 個介面給 GPU 用，1 個給 CPU 用。

<div class="kb"><div class="fig"><svg viewBox="0 0 900 450" role="img" aria-labelledby="topo-t topo-d">
<title id="topo-t">289-800G 網路總覽，以 1 SU 為例</title>
<desc id="topo-d">四台 SR680a V4 組成一個 SU。每個節點的 8 個 800G 介面拆成兩組 400G，分別接到兩台 SN5610，各為一個 plane。每個節點另有 2 條 100G 接到 N-S 交換器，儲存與 service node 也接在這台。管理埠接到 1GbE 管理交換器。</desc>
<text class="s" x="585" y="22" text-anchor="middle">企業網路與使用者</text>
<path class="l l-ns" d="M585 30V60"/>
<rect class="box b-p1" x="40" y="60" width="190" height="70" rx="6"/>
<text class="t" x="135" y="91" text-anchor="middle">SN5610 #1</text>
<text class="s" x="135" y="111" text-anchor="middle">E-W · Plane 1</text>
<rect class="box b-p2" x="250" y="60" width="190" height="70" rx="6"/>
<text class="t" x="345" y="91" text-anchor="middle">SN5610 #2</text>
<text class="s" x="345" y="111" text-anchor="middle">E-W · Plane 2</text>
<rect class="box b-ns" x="490" y="60" width="190" height="70" rx="6"/>
<text class="t" x="585" y="91" text-anchor="middle">100GbE 交換器</text>
<text class="s" x="585" y="111" text-anchor="middle">N-S · 對外與儲存</text>
<rect class="box b-oob" x="710" y="60" width="150" height="70" rx="6"/>
<text class="t" x="785" y="91" text-anchor="middle">1GbE 管理交換器</text>
<text class="s" x="785" y="111" text-anchor="middle">OOB</text>
<path class="l l-p1" d="M135 250V130"/>
<text class="t" x="147" y="186">Port 1 → Plane 1</text>
<text class="s" x="147" y="204">每節點 8× 400G</text>
<path class="l l-p2" d="M345 250V130"/>
<text class="t" x="357" y="186">Port 2 → Plane 2</text>
<text class="s" x="357" y="204">每節點 8× 400G</text>
<path class="l l-ns" d="M585 250V130"/>
<text class="s" x="597" y="204">每節點 2× 100G</text>
<path class="l l-ns" d="M740 250V160H650V130"/>
<text class="s" x="752" y="204">100G</text>
<rect class="grp" x="40" y="250" width="640" height="120" rx="6"/>
<text class="t" x="56" y="273">1 SU = 4× SR680a V4，共 32 顆 GPU</text>
<rect class="box" x="56" y="284" width="140" height="70" rx="4"/>
<text class="t" x="126" y="314" text-anchor="middle">節點 1</text>
<text class="s" x="126" y="334" text-anchor="middle">8× HGX B300</text>
<rect class="box" x="212" y="284" width="140" height="70" rx="4"/>
<text class="t" x="282" y="314" text-anchor="middle">節點 2</text>
<text class="s" x="282" y="334" text-anchor="middle">8× HGX B300</text>
<rect class="box" x="368" y="284" width="140" height="70" rx="4"/>
<text class="t" x="438" y="314" text-anchor="middle">節點 3</text>
<text class="s" x="438" y="334" text-anchor="middle">8× HGX B300</text>
<rect class="box" x="524" y="284" width="140" height="70" rx="4"/>
<text class="t" x="594" y="314" text-anchor="middle">節點 4</text>
<text class="s" x="594" y="334" text-anchor="middle">8× HGX B300</text>
<rect class="grp" x="710" y="250" width="150" height="120" rx="6"/>
<rect class="box" x="722" y="262" width="126" height="44" rx="4"/>
<text class="t" x="785" y="289" text-anchor="middle">ONTAP 儲存</text>
<rect class="box" x="722" y="314" width="126" height="44" rx="4"/>
<text class="t" x="785" y="341" text-anchor="middle">Service node</text>
<path class="l l-oob" d="M860 95H882V410H360V370"/>
<path class="l l-oob" d="M785 410V370"/>
<text class="s" x="372" y="433">OOB：每個節點的 XCC 與 1GbE 埠</text>
</svg></div><ul class="legend">
<li><svg viewBox="0 0 34 8"><path class="l l-p1" d="M2 4H32"/></svg>E-W Plane 1（400G）</li>
<li><svg viewBox="0 0 34 8"><path class="l l-p2" d="M2 4H32"/></svg>E-W Plane 2（400G）</li>
<li><svg viewBox="0 0 34 8"><path class="l l-ns" d="M2 4H32"/></svg>N-S（100G）</li>
<li><svg viewBox="0 0 34 8"><path class="l l-oob" d="M2 4H32"/></svg>OOB（1GbE）</li>
</ul></div>

圖 1：台灣 1 到 2 SU 規模常見的接法。E-W 用兩台 SN5610，N-S 用獨立的 100GbE 交換器。

| 網路 | 負責什麼 | 速率 | 什麼時候用到 |
|---|---|---|---|
| E-W 運算網路 | 不同節點的 GPU 互相交換資料 | 每顆 GPU 800G（2× 400G） | 跨節點訓練與微調 |
| N-S 匯聚網路 | 使用者連線、讀寫儲存、in-band 管理 | 標準 2× 400G，精簡做法 2× 100G | 所有 workload |
| OOB 管理網路 | XCC 遠端管理、交換器管理 | 1GbE | 安裝、監控、故障排除 |

## E-W：一個網路孔為什麼要接兩台交換器 { #dual-plane }

SR680a V4 的 HGX B300 主機板內建 8 個 ConnectX-8，對應 slot 9 到 16 的 8 個 OSFP cage，接線都在機身前方，每個 cage 是 800G。800G 不是一條線，而是兩條 400G。插進 cage 的 twin-port 收發器上有兩個光纖孔，Port 1 一律接 Plane 1，Port 2 一律接 Plane 2。

<div class="kb"><div class="fig"><svg viewBox="0 0 900 300" role="img" aria-labelledby="cab-t cab-d">
<title id="cab-t">一個 OSFP cage 的接線方式</title>
<desc id="cab-d">伺服器的 ConnectX-8 OSFP cage 插入 flat top 的 twin-port 收發器。收發器的 Port 1 經 MPO-12/APC 多模光纖接到 SN5610 一號機，屬於 Plane 1。Port 2 接到 SN5610 二號機，屬於 Plane 2。交換器端使用 finned top 的 twin-port 收發器。</desc>
<rect class="grp" x="20" y="30" width="200" height="240" rx="6"/>
<text class="t" x="36" y="58">SR680a V4</text>
<text class="s" x="36" y="78">slot 9–16，共 8 個 cage</text>
<rect class="box" x="36" y="115" width="168" height="70" rx="4"/>
<text class="t" x="120" y="146" text-anchor="middle">ConnectX-8 OSFP cage</text>
<text class="s" x="120" y="166" text-anchor="middle">800G = 2× 400G</text>
<text class="s" x="36" y="216">8 個 cage 的接法完全相同</text>
<path class="l l-ink" d="M204 150H250"/>
<rect class="box" x="250" y="85" width="180" height="130" rx="6"/>
<text class="s" x="262" y="116">伺服器端</text>
<text class="t" x="262" y="146">Twin-port 收發器</text>
<text class="s" x="262" y="165">Flat top · BQMJ</text>
<rect class="box b-p1" x="372" y="97" width="46" height="28" rx="4"/>
<text class="t" x="395" y="116" text-anchor="middle">P1</text>
<rect class="box b-p2" x="372" y="175" width="46" height="28" rx="4"/>
<text class="t" x="395" y="194" text-anchor="middle">P2</text>
<path class="l l-p1" d="M418 111C530 111 540 89 652 89"/>
<path class="l l-p2" d="M418 189C530 189 540 219 652 219"/>
<text class="t" x="440" y="82">Port 1 → Plane 1</text>
<text class="s" x="440" y="146">MPO-12/APC 多模光纖</text>
<text class="s" x="440" y="164">每條 400G</text>
<text class="t" x="440" y="236">Port 2 → Plane 2</text>
<rect class="grp" x="640" y="30" width="240" height="110" rx="6"/>
<text class="t" x="652" y="54">SN5610 #1 · Plane 1</text>
<rect class="box b-p1" x="652" y="64" width="150" height="50" rx="4"/>
<text class="t" x="727" y="85" text-anchor="middle">Twin-port 收發器</text>
<text class="s" x="727" y="103" text-anchor="middle">Finned top · CB2U</text>
<text class="s" x="652" y="131">一個 cage 收 2 條 400G</text>
<rect class="grp" x="640" y="160" width="240" height="110" rx="6"/>
<text class="t" x="652" y="184">SN5610 #2 · Plane 2</text>
<rect class="box b-p2" x="652" y="194" width="150" height="50" rx="4"/>
<text class="t" x="727" y="215" text-anchor="middle">Twin-port 收發器</text>
<text class="s" x="727" y="233" text-anchor="middle">Finned top · CB2U</text>
<text class="s" x="652" y="261">一個 cage 收 2 條 400G</text>
</svg></div></div>

圖 2：一個 cage 的接線。每個節點重複 8 次，所以每個節點有 16 條光纖，8 條到 Plane 1，8 條到 Plane 2。

### 設計原則

- 兩個 plane 是兩張完全獨立的網路。分流由 ConnectX-8 處理，GPU 與應用程式不需要知道有兩個 plane，負載平衡由 NCCL 完成。
- 任何一台交換器故障，另一個 plane 仍然可以運作，不會整座叢集停擺。
- 接線規則只有一條：Port 1 到 Plane 1，Port 2 到 Plane 2。接反是現場最常見的錯誤。
- 純推論的環境通常用不到 E-W。跨節點的訓練與微調才需要，而且每顆 GPU 至少要有 200G。

## 收發器與線材 { #parts }

E-W 每一條連線都由三樣東西組成：伺服器端收發器、光纖、交換器端收發器。三樣都有容易買錯的地方。

| 位置 | 品項 | Feature code | 每節點 |
|---|---|---|---:|
| 伺服器端（ConnectX-8） | NDRx2 OSFP800 多模 twin-port 收發器，flat top | `BQMJ` | 8 |
| 交換器端（SN5610） | MMA4Z00-NS-T OSFP 多模 twin-port 收發器，finned top | `CB2U` | 8 |
| 光纖 | NDR 多模光纖，MPO-12/APC，5 / 7 / 10 m | `BQJP` `BQJQ` `BQJR` | 16 |

數量只算 E-W。Lenovo Press 的標準配置另外含 N-S 用的 B3240 DPU，所以官方表格是每節點 9 顆交換器端收發器、18 條光纖。

### 三個容易買錯的地方

1. **外殼形狀。** 伺服器端用 flat top，交換器端用 finned top（頂部有散熱鰭片）。兩種不能互換，插錯會卡住或散熱不足。
2. **接頭研磨方式。** 這一代用的是 MPO-12/APC，接頭外殼是綠色。機房裡常見的 40G、100G SR4 光纖是 UPC 接頭，兩者不相容。
3. **光纖種類與距離。** 多模光纖，OM4 最長 50 m，OM3 最長 30 m。跨機櫃或跨排時要先量實際走線長度，再決定 5、7 或 10 m。

### 實體長什麼樣子 { #look }

多數人沒有親手拿過這些元件。以下是自繪的示意圖，重點放在分辨方式。

<div class="kb"><div class="fig"><svg viewBox="0 0 900 215" role="img" aria-labelledby="f3t f3d">
<title id="f3t">Finned top 與 flat top 收發器的側面示意</title>
<desc id="f3d">左邊是 finned top：收發器本體上方有一排散熱鰭片，用在 SN5610 交換器端。右邊是 flat top：頂部平整，用在 SR680a V4 伺服器端。兩者前端都有光纖孔與拉環，後端是插入 cage 的金手指。</desc>
<text class="t" x="50" y="40">Finned top</text>
<text class="s" x="50" y="60">頂部有散熱鰭片 · 交換器端（SN5610）· CB2U</text>
<rect class="tab" x="40" y="128" width="32" height="8" rx="3"/>
<rect class="box" x="70" y="116" width="20" height="32" rx="2"/>
<rect class="box" x="90" y="110" width="280" height="44" rx="3"/>
<rect class="grp" x="370" y="124" width="26" height="14"/>
<rect class="fin" x="182" y="92" width="8" height="18"/>
<rect class="fin" x="200" y="92" width="8" height="18"/>
<rect class="fin" x="218" y="92" width="8" height="18"/>
<rect class="fin" x="236" y="92" width="8" height="18"/>
<rect class="fin" x="254" y="92" width="8" height="18"/>
<rect class="fin" x="272" y="92" width="8" height="18"/>
<rect class="fin" x="290" y="92" width="8" height="18"/>
<rect class="fin" x="308" y="92" width="8" height="18"/>
<rect class="fin" x="326" y="92" width="8" height="18"/>
<rect class="fin" x="344" y="92" width="8" height="18"/>
<text class="s" x="182" y="84">散熱鰭片</text>
<text class="s" x="40" y="182">拉環與光纖孔</text>
<text class="s" x="300" y="182">金手指，插入 cage</text>
<text class="t" x="500" y="40">Flat top</text>
<text class="s" x="500" y="60">頂部平整 · 伺服器端（SR680a V4）· BQMJ</text>
<rect class="tab" x="490" y="128" width="32" height="8" rx="3"/>
<rect class="box" x="520" y="116" width="20" height="32" rx="2"/>
<rect class="box" x="540" y="110" width="280" height="44" rx="3"/>
<rect class="grp" x="820" y="124" width="26" height="14"/>
<text class="s" x="490" y="182">拉環與光纖孔</text>
<text class="s" x="750" y="182">金手指，插入 cage</text>
</svg></div></div>

圖 3：finned top 與 flat top 的側面。SN5610 的 cage 靠收發器自己的鰭片散熱，所以交換器端用 finned top。伺服器端的 cage 自帶散熱片，所以用 flat top。

<div class="kb"><div class="fig"><svg viewBox="0 0 900 250" role="img" aria-labelledby="f4t f4d">
<title id="f4t">MPO-12/APC 接頭正面與 twin-port 收發器正面示意</title>
<desc id="f4d">左邊是 MPO-12/APC 光纖接頭的正面：綠色外殼，上方有定位鍵，中間一排 12 個光纖位置，兩側各 4 條使用，中間 4 條不使用，最外側是兩個定位孔。右邊是 twin-port 收發器的正面：並排兩個直立的 MPO 孔，每個孔走一條 400G。</desc>
<text class="t" x="40" y="36">MPO-12/APC 光纖接頭正面</text>
<rect class="box" x="190" y="58" width="60" height="14" rx="2"/>
<text class="s" x="258" y="68">定位鍵</text>
<rect class="box b-apc" x="40" y="70" width="360" height="110" rx="8"/>
<rect class="grp" x="70" y="100" width="300" height="50" rx="4"/>
<circle class="hole" cx="92" cy="125" r="8"/>
<circle class="hole" cx="348" cy="125" r="8"/>
<circle class="dot" cx="125.0" cy="125" r="5"/>
<circle class="dot" cx="142.3" cy="125" r="5"/>
<circle class="dot" cx="159.5" cy="125" r="5"/>
<circle class="dot" cx="176.8" cy="125" r="5"/>
<circle class="dot-off" cx="194.1" cy="125" r="5"/>
<circle class="dot-off" cx="211.4" cy="125" r="5"/>
<circle class="dot-off" cx="228.6" cy="125" r="5"/>
<circle class="dot-off" cx="245.9" cy="125" r="5"/>
<circle class="dot" cx="263.2" cy="125" r="5"/>
<circle class="dot" cx="280.5" cy="125" r="5"/>
<circle class="dot" cx="297.7" cy="125" r="5"/>
<circle class="dot" cx="315.0" cy="125" r="5"/>
<text class="s" x="151" y="170" text-anchor="middle">4 條傳送</text>
<text class="s" x="220" y="170" text-anchor="middle">4 條不使用</text>
<text class="s" x="289" y="170" text-anchor="middle">4 條接收</text>
<text class="s" x="40" y="204">綠色外殼代表 APC 斜角研磨，兩側圓孔是定位孔</text>
<text class="s" x="40" y="222">多模光纖線是水藍色，拉環是棕褐色</text>
<text class="t" x="500" y="36">Twin-port 收發器正面</text>
<rect class="box" x="540" y="70" width="240" height="110" rx="6"/>
<rect class="grp b-apc" x="580" y="84" width="56" height="82" rx="4"/>
<text class="t" x="608" y="130" text-anchor="middle">400G</text>
<rect class="grp b-apc" x="684" y="84" width="56" height="82" rx="4"/>
<text class="t" x="712" y="130" text-anchor="middle">400G</text>
<text class="s" x="500" y="204">一顆收發器有兩個直立的 MPO 孔，各走一條 400G</text>
<text class="s" x="500" y="222">接線前先確認哪一個是 Port 1、哪一個是 Port 2</text>
</svg></div></div>

圖 4：左邊是光纖接頭的正面，右邊是 twin-port 收發器的正面。

**插上 SN5610 之後。** SN5610 正面有 64 個 OSFP cage。每個 cage 插一顆 finned top 收發器，就變成兩個 400G 光纖孔，所以一台 SN5610 最多有 128 個 400G 連接埠。每個孔各接一條 MPO-12/APC 光纖，接頭的定位鍵對準才插得進去。

**安裝時的三個習慣。**

- 防塵蓋留著。收發器或光纖沒接線時都要蓋回去。
- 插入前清潔接頭端面。多數連線問題來自端面髒污。
- 接在同一顆 twin-port 收發器上的兩條光纖，要用同一種規格。

**想看實體照片。** 原廠文件有清楚的照片與尺寸圖：

- [NVIDIA MMA4Z00-NS 產品頁](https://docs.nvidia.com/networking/display/800gmma4z00ns)：finned top 與 flat top 的實體照片。
- [NVIDIA MMA4Z00-NS 規格頁](https://networking-docs.nvidia.com/800gmma4z00ns/specifications)：MPO-12/APC 接頭照片與收發器三視圖。
- [Lenovo Press LP2286](https://lenovopress.lenovo.com/lp2286-lenovo-hybrid-ai-289-platform-guide)：Figure 9 是 dual-plane 的接線圖，Figure 12 是 SR680a V4 的機身照片。

## 從 1 台到 16 台，要準備什麼 { #scale }

4 個節點是一個 SU（Scalable Unit），也就是 32 顆 GPU。選擇節點數，看兩台 SN5610 的做法需要多少料。

<div class="kb"><div class="sizer">
<fieldset class="seg">
<legend>AI 運算節點數</legend>
<label><input type="radio" name="nodes" id="nodes-1" value="1"><span>1</span></label>
<label><input type="radio" name="nodes" id="nodes-2" value="2"><span>2</span></label>
<label><input type="radio" name="nodes" id="nodes-4" value="4" checked><span>4</span></label>
<label><input type="radio" name="nodes" id="nodes-8" value="8"><span>8</span></label>
<label><input type="radio" name="nodes" id="nodes-12" value="12"><span>12</span></label>
<label><input type="radio" name="nodes" id="nodes-16" value="16"><span>16</span></label>
</fieldset>
<p class="sizer-head"><strong id="o-su">1 SU</strong><small><span id="o-gpu">32</span> 顆 GPU</small></p>
<p class="cage"><span>每台 SN5610 已使用的 OSFP cage</span><b><span id="o-cage">16</span> / 64</b></p>
<div class="bar"><i id="o-bar"></i></div>
<div class="tbl">
<table class="kb-table">
<thead><tr><th>項目</th><th>Feature code</th><th class="num">數量</th></tr></thead>
<tbody>
<tr><td>E-W 400G 連線</td><td></td><td class="num" id="o-links">64</td></tr>
<tr><td>伺服器端 twin-port 收發器（flat top）</td><td><span class="pn">BQMJ</span></td><td class="num" id="o-bqmj">32</td></tr>
<tr><td>交換器端 twin-port 收發器（finned top）</td><td><span class="pn">CB2U</span></td><td class="num" id="o-cb2u">32</td></tr>
<tr><td>MPO-12/APC 多模光纖</td><td><span class="pn">BQJP</span> <span class="pn">BQJQ</span> <span class="pn">BQJR</span></td><td class="num" id="o-fiber">64</td></tr>
<tr><td>N-S 100G 連線（每節點 2 條）</td><td></td><td class="num" id="o-ns">8</td></tr>
<tr><td>OOB 1GbE 埠（每節點 XCC 與 1GbE 各 1）</td><td></td><td class="num" id="o-oob">8</td></tr>
</tbody>
</table>
</div>
<p class="note" id="o-note">一個完整的 SU。兩台 SN5610 各用掉四分之一的 cage，之後加台只要補收發器與光纖。</p>
</div></div>

### 兩台還是四台 SN5610

Lenovo Press 的標準設計從 1 SU 起就是四台 SN5610。台灣多數案子落在 1 到 2 SU，所以常用兩台的精簡做法。兩種都是 dual-plane，差別在容錯與擴充上限。

| | <span class="kb-tag std">標準</span>四台 SN5610 | <span class="kb-tag tw">精簡</span>兩台 SN5610 |
|---|---|---|
| Plane 組成 | 每個 plane 兩台，單數與雙數的網卡分開接 | 每個 plane 一台，8 個網卡都接同一台 |
| 一台交換器故障 | 保有 75% 頻寬 | 保有 50% 頻寬 |
| 擴充上限 | 4 SU 內不需要 spine；加 leaf 與 spine 可到 8 SU，最大 32 SU | 4 SU（16 節點、128 顆 GPU），兩台的 64 個 cage 全部用完 |
| 超過上限時 | 加交換器，既有接線大致不動 | 要改成標準設計並重新佈線 |
| 適合 | 確定會超過 4 SU，或不能接受頻寬減半 | 1 到 2 SU 起步，重視初期成本 |

## 情境：400G 與 800G 節點混用 { #mixed }

客戶手上常常不只一代 GPU。H200、B200 世代的節點（例如 SR680a V3）用的是 8 張單埠 400G 網卡，可能是 ConnectX-7 或 BlueField-3 B3140H，接頭是 QSFP112。B300 節點則是 8 個 800G 的 twin-port cage。兩種節點可以接在同一組 SN5610 上。

<div class="kb"><div class="fig"><svg viewBox="0 0 900 300" role="img" aria-labelledby="f5t f5d">
<title id="f5t">400G 節點與 800G 節點共用兩台 SN5610</title>
<desc id="f5d">左邊的 400G 節點有 8 張單埠網卡，單數網卡接 SN5610 一號機，雙數網卡接二號機。右邊的 800G 節點有 8 個 twin-port cage，每個 cage 的 Port 1 接一號機，Port 2 接二號機。</desc>
<rect class="box" x="350" y="40" width="200" height="70" rx="6"/>
<text class="t" x="450" y="71" text-anchor="middle">SN5610 #1</text>
<text class="s" x="450" y="91" text-anchor="middle">交換器端 CB2U</text>
<rect class="box" x="350" y="190" width="200" height="70" rx="6"/>
<text class="t" x="450" y="221" text-anchor="middle">SN5610 #2</text>
<text class="s" x="450" y="241" text-anchor="middle">交換器端 CB2U</text>
<rect class="grp" x="20" y="85" width="200" height="130" rx="6"/>
<text class="t" x="36" y="112">400G 節點</text>
<text class="s" x="36" y="132">H200 或 B200</text>
<text class="s" x="36" y="158">8× 單埠 400G 網卡</text>
<text class="s" x="36" y="176">QSFP112 · BQJZ</text>
<text class="s" x="36" y="200">每顆 GPU 400G</text>
<rect class="grp" x="680" y="85" width="200" height="130" rx="6"/>
<text class="t" x="696" y="112">800G 節點</text>
<text class="s" x="696" y="132">B300</text>
<text class="s" x="696" y="158">8× twin-port cage</text>
<text class="s" x="696" y="176">OSFP · BQMJ</text>
<text class="s" x="696" y="200">每顆 GPU 800G</text>
<path class="l l-ink" d="M220 125C290 125 290 75 350 75"/>
<path class="l l-ink" d="M220 175C290 175 290 225 350 225"/>
<text class="s" x="232" y="146">單數網卡 → #1</text>
<text class="s" x="232" y="164">雙數網卡 → #2</text>
<path class="l l-p1" d="M680 125C610 125 610 75 550 75"/>
<path class="l l-p2" d="M680 175C610 175 610 225 550 225"/>
<text class="s" x="566" y="146">Port 1 → #1</text>
<text class="s" x="566" y="164">Port 2 → #2</text>
</svg></div></div>

圖 5：兩代節點共用兩台 SN5610。交換器端的收發器與光纖完全相同，差別在伺服器端。

### 哪些可以共用

- **交換器。** 同一台 SN5610 可以同時接兩種節點。
- **交換器端收發器。** 同一顆 `CB2U`。它的兩個 400G 孔各自獨立，一個孔可以接 800G 節點，另一個孔可以接 400G 節點。
- **光纖。** 都是 MPO-12/APC 多模光纖（`BQJP` `BQJQ` `BQJR`）。

### 哪些不一樣

| | 400G 節點（H200、B200） | 800G 節點（B300） |
|---|---|---|
| GPU 網路介面 | 8 張單埠 400G 網卡，QSFP112 | 8 個 twin-port cage，OSFP |
| 伺服器端收發器 | `BQJZ`，單埠，每節點 8 顆 | `BQMJ`，twin-port flat top，每節點 8 顆 |
| 每節點 E-W 光纖 | 8 條 | 16 條 |
| 每節點交換器端收發器 | 4 顆 | 8 顆 |
| 每台 SN5610 佔用的 cage | 2 個 | 4 個 |
| 接法 | 單數網卡接 #1，雙數網卡接 #2 | 每個 cage 的 Port 1 接 #1，Port 2 接 #2 |
| 每顆 GPU 的頻寬 | 400G | 800G |

### 規劃時要注意

1. **重新算 cage。** 400G 節點在每台 SN5610 用 2 個 cage，800G 節點用 4 個。例如一台 B200 加一台 B300，每台 SN5610 用掉 6 個 cage。
2. **伺服器端收發器不能互換。** `BQJZ` 是 QSFP112 單埠，`BQMJ` 是 OSFP twin-port，外型與孔數都不同，訂料時要按節點分開算。
3. **先決定兩代 GPU 怎麼用。** 各自成為一個資源池最單純，兩代節點只是共用交換器。如果要讓同一個訓練工作跨兩代節點，網路的劃分要另外設計。
4. **交換器之間的互連。** Lenovo Press 的 400G 標準設計在兩台 leaf 之間有互連，兩台 SN5610 的 800G dual-plane 則沒有。混用時要不要互連、怎麼跟 dual-plane 並存，需要逐案設計。

!!! note "這一段的查證範圍"
    可共用的元件、各節點的料件數量與接法，已對照 Lenovo Press LP2286 與 NVIDIA 收發器文件。第 3、4 點牽涉 plane 與互連的細部設計，請逐案與原廠確認。

## N-S：一定要用 DPU 嗎 { #ns }

標準設計在每個節點的 slot 2 放一張 BlueField-3 B3240 DPU，提供 2× 400G，同時負責儲存、對外連線與 in-band 管理。DPU 的價值在多租戶隔離、儲存加速與安全功能。

如果平台只給單一團隊使用，沒有多租戶需求，可以改用一般網卡。這是台灣目前最常見的做法。

| | <span class="kb-tag std">標準</span>B3240 DPU | <span class="kb-tag tw">精簡</span>100G 網卡 |
|---|---|---|
| 每節點介面 | 2× 400G QSFP112 | 2× 100G QSFP56（ConnectX-6 Dx） |
| 接到哪裡 | SN5610 匯聚網路 | 獨立的 100GbE 交換器 |
| 儲存與 service node | 同一張匯聚網路 | 接在同一台 100GbE 交換器 |
| 收發器與線 | 伺服器端 `BQJZ`，MPO-12/APC 多模光纖 | 100G SR4 QSFP28，MPO-12/UPC 多模光纖 |
| 取捨 | 功能完整，成本與設定複雜度高 | 成本低、維運單純，沒有 DPU 的隔離與加速功能 |

- 8 顆 GPU 的節點讀資料集、寫 checkpoint 的量很大，25G 會成為瓶頸，N-S 建議至少 100G。
- 100G SR4 用的是 UPC 接頭，E-W 用的是 APC 接頭。兩種光纖外觀相近，進機房前要分開標示。

## OOB 管理網路 { #oob }

每個節點至少有兩條 1GbE：XCC 管理埠與主機板的 1GbE 埠。配了 DPU 的話再加 DPU 的管理埠，共三條。1 SU 約需 8 到 12 個 1GbE 埠，可以用一台 SN2201（48 埠 1GbE），或沿用機房既有的管理交換器。SN5610、N-S 交換器與儲存的管理埠也接在這張網路上。

## 規劃實例 { #case }

以 1 SU 為例，把這一章的選擇放在一起看。這是彙整多個規劃案的典型做法，完整的架構見[匿名參考架構](reference-architectures.md#medium)。

**情境。** 4 個節點，內部單一團隊使用，沒有多租戶需求。

**選擇。** E-W 用兩台 SN5610 的 dual-plane。N-S 不配 DPU，改用 100G 網卡接獨立的 100GbE 交換器，ONTAP 儲存與 service node 接在同一台。OOB 沿用既有的 1GbE 管理交換器。

**理由。** 兩台 SN5610 在 1 SU 只用掉四分之一的 cage，加到 2 SU 不需要再買交換器。沒有多租戶就用不到 DPU 的隔離功能。

**下單前確認。** 收發器外殼（flat top 與 finned top 各幾顆）、光纖接頭（APC 與 UPC 各幾條）、機櫃之間的實際走線長度。

## 常見問題 { #faq }

??? question "只買一台或兩台，需要買 E-W 交換器嗎？"
    單一節點內的 8 顆 GPU 透過 NVLink 互連，不需要交換器。兩台以上如果只跑推論，每台各自服務，也可以先不建 E-W。要做跨節點的訓練或微調時才需要。建議一開始就把 8 個 cage 的收發器與機櫃走線空間規劃進去。

??? question "兩個 plane 之間需要互連嗎？"
    兩台 SN5610 的做法不需要。兩個 plane 是獨立的網路，分流由 ConnectX-8 與 NCCL 處理。

??? question "機房現有的 MPO 光纖可以直接用嗎？"
    多數不行。E-W 需要 MPO-12/APC 接頭的多模光纖。既有 40G、100G 用的多半是 UPC 接頭，接上去光功率不足或連不起來。N-S 如果用 100G SR4，則是用 UPC 接頭，既有光纖有機會沿用。

??? question "可以用銅纜取代光纖嗎？"
    小規模、設備在同一櫃或相鄰機櫃時，可以評估用銅纜取代部分光纖來降低成本。能不能用取決於距離與支援清單，需要逐案確認。

??? question "之後要超過 4 SU 怎麼辦？"
    兩台 SN5610 的上限是 4 SU。超過時要改成四台以上的 leaf 與 spine 架構，既有光纖需要重新佈線。如果一年內就有機會超過 4 SU，一開始就應該選標準設計。

??? question "節點數是奇數有影響嗎？"
    E-W 沒有影響。標準設計的 N-S 是一顆交換器端收發器服務兩個節點，節點數是奇數時要多買一顆。

## 延伸閱讀 { #refs }

- [Lenovo Hybrid AI 289 Platform Guide（LP2286）](https://lenovopress.lenovo.com/lp2286-lenovo-hybrid-ai-289-platform-guide)：拓撲、各規模的交換器數量、收發器與線材料號。
- [NVIDIA MMA4Z00-NS twin-port 收發器文件](https://docs.nvidia.com/networking/display/800gmma4z00ns)：flat top 與 finned top 的差異、MPO-12/APC 接頭、光纖距離。

---

草稿 v0.3，2026-11-27。依 Lenovo Press LP2286（2026-09-09 版）與台灣地區的規劃經驗整理。
