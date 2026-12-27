<div align="center">

# MMIF Metrics

### 图像融合评估指标库

Image Quality and Image Fusion Metrics

**201 项评估指标 · 128 项单图指标 · 73 项双源融合指标**

[在线计算](https://mmifusion.github.io/metrics.html#metric-lab) · [查阅公式](https://mmifusion.github.io/metrics.html#metric-guide) · [MMIFusion 主页](https://mmifusion.github.io/)

</div>

## 选择评估方式

| 评估方式 | 输入图像 | 指标示例 |
| --- | --- | --- |
| 单图评估（128 项） | 一张待评估图像 | EN、SD、SF、AG、NIQE、BRISQUE |
| 双源融合评估（73 项） | 已配准且尺寸一致的红外图、可见光图和融合图 | MI、SCD、VIF、Qabf、SSIM、NABF |

双源融合评估还会显示融合图自身的 EN、SD、SF 和 AG。这 4 项已计入单图指标。

## 在线使用

1. 打开[在线计算台](https://mmifusion.github.io/metrics.html#metric-lab)，选择单图评估或双源融合评估。
2. 使用内置示例，或选择本地图片。图像在浏览器中处理，无需上传到服务器。
3. 按名称或用途筛选结果，点击指标查看公式、适用条件和参考来源，或将结果导出为 CSV。

## 项目进度

目前可在 MMIFusion 主站使用上述功能。独立项目主页正在准备中，Python 实现将在本仓库开源。

由微信公众号「多模态信息融合」维护。
