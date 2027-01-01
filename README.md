# 我的数字花园 🌱

基于 [Quartz](https://quartz.jzhao.xyz/) 构建的个人数字花园，用于知识管理和思维网络的可视化展示。

## ✨ 特性

- 🔗 **双向链接**：文章之间自动建立关联关系
- 🌐 **知识图谱**：可视化展示知识网络结构
- 🔍 **全文搜索**：快速查找相关内容
- 📱 **响应式设计**：支持各种设备访问
- ⚡ **快速加载**：静态站点生成，访问速度极快

## 🚀 本地开发

1. 克隆仓库
```bash
git clone https://github.com/pkm365/my-digital-garden.git
cd my-digital-garden
```

2. 安装依赖
```bash
npm install
```

3. 安装插件并启动开发服务器
```bash
npx quartz plugin install
npx quartz build --serve
```

4. 打开浏览器访问 `http://localhost:8080`

## 📝 内容管理

- 所有文章存放在 `content/` 目录下
- 使用 Markdown 格式编写
- 支持 frontmatter 元数据
- 使用 `[[文章标题]]` 语法创建双向链接

## 🌐 部署

本项目自动部署到 Cloudflare Pages，每次提交到 main 分支都会触发自动构建和部署。

- **构建命令**: `npx quartz plugin install && npx quartz build`（Quartz v5 需要先安装插件；`npx quartz build` 在缺少插件时也会自动安装）
- **输出目录**: `public`

## 📁 项目结构

```
my-digital-garden/
├── content/           # Markdown 内容文件
├── quartz/           # Quartz 核心文件
├── public/           # 生成的静态文件
├── package.json      # 项目配置
└── README.md         # 项目说明
```

## 🛠️ 技术栈

- **静态站点生成器**: [Quartz v5](https://quartz.jzhao.xyz/)
- **内容格式**: Markdown + frontmatter
- **托管平台**: Cloudflare Pages
- **开发语言**: TypeScript + React (Preact)

## 📄 许可证

MIT License - 详见 [LICENSE.txt](LICENSE.txt) 文件

---

💡 这是一个活跃的知识花园，内容会持续更新和完善。
