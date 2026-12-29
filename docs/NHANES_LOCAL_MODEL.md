# NHANES v5 本地结局估计模型

## 范围

本地系统使用已训练完成的 `nhanes_12outcomes_targeted_20261016_005`，不重新训练，不修改阿里云或 YHT。每人一次输入可请求 12 个结局；模型适用性或输入条件不满足时，对应结局显示原因，不能编造数值。

模型针对 NHANES 2009–2018 美国调查数据中的同期测量进行条件估计，不代表重金属的因果效应，不预测未来发病率，不用于个体诊断。时间验证已在研发阶段多次查看，属于探索性验证，不是外部临床验证。

## 资产与完整性

- 源包：`E:/NHANES_XGBoost_Targeted_2009-2018_20261016_v5`。
- 本地目录：项目根 `models/nhanes_v5`，含 24 个 full/basic 模型卡、24 个原生 UBJSON/CatBoost 组件、1 个 registry。
- `integrity.json` 保存全部 49 个推理文件的 SHA256；`LOCAL_ASSET_RECEIPT.json` 记录源包与复制核验结果。
- 仅复制推理资产，不复制训练集、测试集、个人记录或预测 CSV。模型卡保留原始研究版本与验证信息。
- 重新准备资产使用下列脚本。它会拒绝覆盖内容不同的已有文件，不会更新 E 盘源包。

```powershell
python scripts/prepare-nhanes-local.py
```

## 独立运行环境

`backend/.venv-prediction` 为本项目独立环境，不复用或升级共享 Anaconda。XGBoost 3.4.1 要求 Python 3.12+；当前专属环境由本机已存在的 Python 3.12 创建。

Linux 训练包为 `xgboost-cpu==3.4.1`；Windows 使用官方 `xgboost==3.4.1` 同版本 wheel，推理明确限定 CPU。CatBoost 同为 `1.2.8`。完整后端与推理依赖由 `backend/requirements-prediction.txt` 声明。

新机器安装：

```powershell
py -3.12 -m venv backend/.venv-prediction
backend/.venv-prediction/Scripts/python.exe -m pip install --only-binary=:all: -r backend/requirements-prediction.txt
backend/.venv-prediction/Scripts/python.exe scripts/prepare-nhanes-local.py --smoke
```

开发启动脚本优先使用该专属环境。也可以明确指定 `OCC_HEALTH_PYTHON` 后运行项目的 `start-dev.bat`。不要为了运行本功能修改系统 Python、重装全局 Anaconda，或安装 GPU/CUDA 环境。

本机准备核验已完成：49 个资产哈希一致；24 个原生模型均在 Windows 的同版本 XGBoost/CatBoost 中加载并完成合成输入预测；未读取训练或测试 CSV、未调用 `fit`。核验回执为 `models/nhanes_v5/LOCAL_RUNTIME_SMOKE.json`。这仅验证运行兼容性，不是临床有效性验证。

## 输入与展示原则

基础模型使用年龄、BMI、性别、全血铅/镉/总汞及匹配定义的个人因素。**铅为 μg/dL；镉、总汞为 μg/L；均为全血。** 尿液、头发或化学形态不明的汞不能直接混入。缺失值保留为缺失，不能填写 0 代替未知。

中国教育分类不能未经确认自动视同美国 NHANES 学历；“吸烟/饮酒”也必须符合研究定义。模型输入映射与界面展示由后端统一处理，不接受客户端伪造的风险等级。

模型对基础输入的部分结局仍弱，系统默认沿用模型卡的可靠性保护：验证表现不达标时不展示数值，不为凑齐 12 个结局而放宽。输出单位、版本、适用条件、验证误差和非诊断提示应同时可见。

本次没有改动原型因果分析、干预建议、群体分析的科学含义；它们不得因接入预测模型而自动宣称已经完成临床验证。

## 本地体验入口

1. 双击项目根 `start-dev.bat`，脚本优先使用 `backend/.venv-prediction`，无需 GPU。
2. 打开 `http://127.0.0.1:3000/risk?mode=individual`，可用“一键填充合成演示”后运行真实模型。
3. 或在数据工作台填写单人资料，生成画像后点击“携带当前数据进入真实指标估计”；原始单位保留，进入预测页需再次确认全血、单位及分析物。
4. 计算后打开本次报告，可下载 CSV/JSON 或打印存为 PDF。修改输入会立即使旧结果失效；刷新页面后不保留个人报告。

一次响应含 12 项结局，当前基础输入版默认 7 项提供探索性估计；血清肌酐、尿素氮、尿白蛋白肌酐比、HbA1c、HDL 胆固醇因验证表现不足，显示原因但不提供数值。页面不是 12 项均可用的医疗预测产品。

群体入口为 `/risk?mode=batch`。先从数据工作台导入数据，再进入逐人估计。除原有导入字段外，真实模型还要求 `BMX_J__BMXBMI`，以及年龄、性别、全血铅、镉和总汞；当前旧的 300 人公开描述性分析示例不含 BMI，不能直接作为模型批量演示。不要猜测 BMI、不要用零填缺失。后端每页最多 500 行，当前界面每页计算 20 行，下载明确限定当前计算页，并保留跳过原因。

预测接口为 `/api/risk/status`、`/demo`、`/predict`、`/predict-batch`。原模拟 `/assess`、`/high-risk/{id}`、`/detail/{id}`、`/report/{id}` 已返回 HTTP 410，不再生成固定患病概率或高危名单。
