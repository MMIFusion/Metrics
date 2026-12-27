<div align="center">

<a href="https://mmifusion.github.io/Metrics/"><img src="docs/assets/observatory.webp" alt="MMIF Metrics · 图像融合评估指标库"></a>

# MMIF Metrics

### 图像融合评估指标库

Image Quality and Image Fusion Metrics

**201 项评估指标 · 128 项单图指标 · 73 项双源融合指标**

[指标主页](https://mmifusion.github.io/Metrics/) · [在线计算](https://mmifusion.github.io/Metrics/lab.html) · [指标手册](https://mmifusion.github.io/Metrics/handbook.html) · [MMIFusion 主站](https://mmifusion.github.io/)

</div>

## 选择评估方式

| 评估方式 | 输入图像 | 指标示例 |
| --- | --- | --- |
| [单图评估（128 项）](https://mmifusion.github.io/Metrics/lab.html?mode=single) | 一张待评估图像 | EN、SD、SF、AG、NIQE、BRISQUE |
| [双源融合评估（73 项）](https://mmifusion.github.io/Metrics/lab.html?sample=entrance) | 已配准且尺寸一致的红外图、可见光图和融合图 | MI、SCD、VIF、Qabf、SSIM、NABF |

双源融合评估还会显示融合图自身的 EN、SD、SF 和 AG。这 4 项已计入单图指标。

## 查阅与引用

在[指标目录](https://mmifusion.github.io/Metrics/#catalog)中搜索中文名、英文名、缩写或 DOI。输入 `EN MI SSIM` 可同时查看三项。点击一行即可查看公式、计算约定、源码与对应文献。

- [对照 VIF、VIFp 和 VIFF](https://mmifusion.github.io/Metrics/?compare=VIF%2CVIFp%2CVIFF)，查看两路求和、两路均值和按局部增益选源的不同之处。
- [对照 MI、NMI 和 QMI](https://mmifusion.github.io/Metrics/?compare=MI%2CNMI%2CQMI)，核对互信息的归一化和双源汇总方式。
- [展开 Qabf](https://mmifusion.github.io/Metrics/#definition-Qabf)，查看两张源图的边缘分量如何加权。

可以逐项复制 LaTeX、引文和 BibTeX。点击星标收藏需要的指标，切换至“已收藏”，即可导出去重书目、离线 HTML 手册或 Markdown 笔记。条目中区分原始研究、基础方法、评测应用和技术文档，请结合实际采用的计算方法选择引用。

## 在线计算

1. 打开[计算台](https://mmifusion.github.io/Metrics/lab.html?sample=entrance)，使用 TNO 示例，或将本地图片拖入对应位置。图像在浏览器中处理，无需上传到服务器。
2. 通过“局部观察”同步放大三张图的对应位置。可按原始像素计算选区得分，导出包含坐标、尺寸、整图与选区分数的 CSV。
3. 通过“方法对比”固定两张源图，添加同一场景下不同方法的融合图，查看各项分数及相对首列的差值。工具会校验尺寸，图像配准需自行确认。
4. 可复制表格、生成 LaTeX 或导出原始精度的 CSV。更换输入或刷新页面前，请保存需要的结果。

## 计算与来源

- 网页位于 [docs](docs/)，沿用 [MMIFusion 主站的 JavaScript 计算引擎](https://github.com/MMIFusion/MMIFusion.github.io/blob/5d71542303d3388814fcb7dd446556b3e8ada8cc/assets/metrics-core.js)。独立 Python 实现将在本仓库另行发布。
- [示例图与处理方式](docs/assets/metric-samples/README.md) · [主站代码许可](docs/assets/MMIFusion-LICENSE.txt) · [BRISQUE 模型说明](docs/assets/BRISQUE-NOTICE.txt) · [像素字体许可](docs/assets/fonts/skylens-OFL.txt)

由微信公众号「多模态信息融合」维护。点击主页右上角的“关注公众号”可查看公众号和学术交流入口。
