# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
Proposed Changes

URL:https://app.netlify.com/projects/jolly-figolla-8efb55/overview

1. UI 层：记账表单改造 (User Interface)
[MODIFY] src/pages/TripDetail.jsx
新增垫资人选择器 (Paid By): 原本默认当前账号就是“付款人”，现在增加一个下拉框，允许您为朋友代记账（比如“这顿饭其实是Bob刷卡的，但我帮他记在系统里”）。
新增参与者选择区 (Split Selection):
记账面板下方拉出一个网格，列出当前房间内的所有人头（带有漂亮的复选框/高亮色块）。
支持一键勾选/取消勾选（比如 5 个人里，这顿饭有 3 个人吃了，就只勾选这 3 个人以内的均摊）。
实时预结算展示: 在输入金额后，动态在被勾选的人头下方显示 (预估每人 ￥XX.XX) 的字样，做到“记账即所见”。
2. 数据与 API 层重构 (Data Binding)
[MODIFY] src/pages/TripDetail.jsx -> handleAddExpense 函数
拦截原来的 allUserIds 获取逻辑。
替换为：收集团队复选框中选中的 selectedUserIds。
将最终构建的 selectedUserIds 传给底层的 API 接口，只向 expense_splits 发起精准插入。
User Review Required
IMPORTANT

关于更精细的分担模式抉择
Verification Plan
在 TripDetail.jsx 改写 UI 渲染勾选格子，保证成员加载后格子自动出现，并默认全选。
记上一笔只属部分成员平摊的大金额消费。
转至 Settlement 结算页面，验证被踢出大金额群聊的成员有没有受到债务波及。
