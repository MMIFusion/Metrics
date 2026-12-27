<div align="center">

<a href="https://mmifusion.github.io/Metrics/"><img src="docs/assets/observatory.webp" alt="MMIF Metrics · 图像融合评估指标库"></a>

# MMIF Metrics

### 图像融合评估指标库

Image Quality and Image Fusion Metrics

**201 项评估指标 · 128 项单图指标 · 73 项双源融合指标**

[指标主页](https://mmifusion.github.io/Metrics/) · [在线计算](https://mmifusion.github.io/Metrics/lab.html) · [指标目录](https://mmifusion.github.io/Metrics/#catalog) · [MMIFusion 主站](https://mmifusion.github.io/)

</div>

## 选择评估方式

| 评估方式 | 输入图像 | 指标示例 |
| --- | --- | --- |
| [单图评估（128 项）](https://mmifusion.github.io/Metrics/lab.html?mode=single) | 一张待评估图像 | EN、SD、SF、AG、NIQE、BRISQUE |
| [双源融合评估（73 项）](https://mmifusion.github.io/Metrics/lab.html?sample=entrance) | 已配准且尺寸一致的红外图、可见光图和融合图 | MI、SCD、VIF、Qabf、SSIM、NABF |

双源融合评估还会显示融合图自身的 EN、SD、SF 和 AG。这 4 项已计入单图指标。

## 查阅与引用

展开[互信息 MI](https://mmifusion.github.io/Metrics/#definition-MI)、[边缘保留度 Qabf](https://mmifusion.github.io/Metrics/#definition-Qabf) 等任意一项，即可查阅公式、计算约定、网页实现和文献来源。可复制 LaTeX、引用文本与 BibTeX，也可收藏多个指标，在“已收藏”中导出去重后的文献。

相同的缩写可能对应不同的计算方式。例如，[VIF](https://mmifusion.github.io/Metrics/#definition-VIF) 对两路结果求和，[VIFp](https://mmifusion.github.io/Metrics/#definition-VIFp) 取均值，[VIFF](https://mmifusion.github.io/Metrics/#definition-VIFF) 采用 Han 等人的融合评价方法。

## 在线计算

1. 打开[计算台](https://mmifusion.github.io/Metrics/lab.html)，选择单图统计或融合对照。
2. 使用内置示例或选择本地图片。图像在浏览器中处理，无需上传到服务器。
3. 按名称或用途筛选结果，点击指标查看公式与出处，或导出 CSV。双源对照还可单独导出 12 项指标的分源得分。

网页位于 [docs](docs/)，采用 MMIFusion 主站的 JavaScript 计算引擎。Python 实现将在本仓库另行发布。

由微信公众号「多模态信息融合」维护。
