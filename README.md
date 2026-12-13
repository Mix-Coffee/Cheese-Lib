# Cheese-Lib

基于 Quartz 的静态知识库站点，用于阅读和检索长篇笔记。

## 功能

- 使用 Quartz 5 构建的静态站点
- 目录树、全文搜索和文章目录
- 深色 / 浅色主题
- 桌面端和移动端响应式阅读布局
- 自定义固定顶栏和正文排版

## 技术栈

- Quartz 5.4.2
- TypeScript / Node.js 22.22+
- Cloudflare Pages

## 目录

```text
chrome/          顶栏样式和浏览器端辅助脚本
quartz/          Quartz 框架（上游源码）
scripts/         内容和构建辅助脚本
quartz.config.yaml
home.md          首页
```

## 内容

站点收录《网络代理指南》，内容改编自公开项目
[network-proxy-guide](https://github.com/ihmily/network-proxy-guide)，
遵循 CC BY-NC-SA 4.0 许可。

其他内容由站点维护者单独管理，不包含在本仓库中。

## 开发

需要 Node.js 22.22 或更高版本。

```bash
npm ci
```

站点通过 Quartz CLI 构建，可用命令和配置见 `package.json` 与
`quartz.config.yaml`。

## 许可

Quartz 使用 MIT 许可；站点内容保留其原始来源的许可。
