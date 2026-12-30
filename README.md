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

## 计算口径

[在线计算](https://mmifusion.github.io/Metrics/lab.html?sample=farm)默认使用下表口径。导出的 CSV 保留原始精度。切换 Qabf 或 OCE 后，请按列名区分不同版本。

| 指标 | 默认算法 | 复现时注意 |
| --- | --- | --- |
| [SSIM](https://mmifusion.github.io/Metrics/#definition-SSIM) | SSIM(IR, F) + SSIM(VIS, F) | 11×11 高斯窗，σ = 1.5，动态范围 255，使用总体协方差。上限 2。旧版同窗均值乘 2 可换算为当前数值。MS-SSIM 仍取两路均值。 |
| [Qabf](https://mmifusion.github.io/Metrics/#definition-Qabf) | 按 [Tang](https://github.com/Linfeng-Tang/Evaluation-for-Image-Fusion) 和 [CDDFuse](https://github.com/Zhaozixiang1228/MMIF-CDDFuse/blob/main/utils/Evaluator.py#L149-L191) 的实现，边界补零，直接取角度差，梯度等幅时沿用 gF 分支 | [Qabf-Circular](https://mmifusion.github.io/Metrics/lab.html?sample=farm&qabf=circular#result-Qabf) 保留旧版，仅取完整窗口，方向按模 π 折返，非零等幅时强度比为 1。 |
| [OCE](https://mmifusion.github.io/Metrics/#definition-OCE) | 两路直方图 KL 散度的均值，使用 log₂ | 融合图缺少源图灰度时为 +∞。[OCE-Smooth](https://mmifusion.github.io/Metrics/lab.html?sample=farm&oce=smooth#result-OCE) 为每个直方图的 256 个灰度级各加 0.5 个计数，再归一化。 |
| MI、VIF、AG | MI 按 bit 求和，VIF 取两路 VIFp 之和，AG 除以 H×W | MI 乘 ln 2 换算为 nat。VIFp 汇总取均值。VIFF 是 Han 等人提出的另一项指标。 |

方法对比只对有明确优选方向的有限值标记最优。常量图和仅一个像素偏离背景的图不参与选优。QP、FMI-EDGE 和 CE 仅作参考。无有效特征或窗口不足时，网页显示“无定义”，CSV 写作 `NA`。PSNR 系列的零误差保留 `Infinity`。

## 计算与来源

- 网站文件位于 [docs](docs/)。当前版本以[本站 JavaScript 计算引擎](docs/assets/metrics-core.js)为准，最初基于 [MMIFusion 主站实现](https://github.com/MMIFusion/MMIFusion.github.io/blob/5d71542303d3388814fcb7dd446556b3e8ada8cc/assets/metrics-core.js)。独立 Python 实现尚未公开。
- [示例图与处理方式](docs/assets/metric-samples/README.md) · [主站代码许可](docs/assets/MMIFusion-LICENSE.txt) · [BRISQUE 模型说明](docs/assets/BRISQUE-NOTICE.txt) · [像素字体许可](docs/assets/fonts/skylens-OFL.txt)

由微信公众号「多模态信息融合」维护。点击主页右上角的“关注公众号”可查看公众号和学术交流入口。
