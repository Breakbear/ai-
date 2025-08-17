# AI 对话生成图片

一个基于 HTML/CSS/JavaScript 原生开发的 AI 对话生成图片网页应用，支持图片生成和文字聊天双模式。

## 功能特性

### 🎨 图片生成模式
- 支持输入提示词生成 AI 图片
- 可选择生成 1-4 张图片
- 集成硅基流动 Kolors AI 生图 API
- 支持图片下载和重新生成
- 每张图片消耗 5 积分

### 💬 聊天模式
- 支持与 AI 进行文字对话
- 集成硅基流动 Qwen/QwQ-32B 模型
- 智能回复和内容扩写
- 每次聊天消耗 1 积分

### 💎 积分系统
- 初始 10,000 积分
- 支持积分充值（演示功能）
- 实时积分余额显示
- 积分不足自动提醒

### 🔧 其他功能
- 对话记录持久化存储
- 支持清空对话和导出 JSON
- API Key 安全管理
- 响应式设计，支持移动端
- 深色主题 UI（参考 Kling AI 设计）

## 技术栈

- **前端**: HTML5 + CSS3 + JavaScript (ES6+)
- **API**: 硅基流动 AI 服务
  - 图片生成: Kwai-Kolors/Kolors
  - 文字聊天: Qwen/QwQ-32B
- **存储**: localStorage (本地存储)
- **字体**: Inter, Roboto

## 快速开始

### 1. 克隆项目
```bash
git clone https://github.com/your-username/ai-chat-image-generator.git
cd ai-chat-image-generator
```

### 2. 启动本地服务器
```bash
# 使用 Python
python -m http.server 8080

# 或使用 Node.js
npx serve .

# 或使用 PHP
php -S localhost:8080
```

### 3. 访问应用
打开浏览器访问 `http://localhost:8080`

### 4. 配置 API Key
1. 点击页面右上角的"设置API"按钮
2. 输入您的硅基流动 API Key
3. 获取 API Key: [硅基流动官网](https://cloud.siliconflow.cn)

## 使用说明

### 图片生成
1. 选择"🎨 生图模式"
2. 输入描述性提示词，如："一只坐在月亮上的猫，赛博朋克风格"
3. 选择生成数量（1-4张）
4. 点击"生成"按钮
5. 等待图片生成完成，可下载或重新生成

### AI 聊天
1. 选择"💬 聊天模式"
2. 输入想要聊天的内容
3. 点击"发送"按钮
4. AI 会智能回复和扩写内容

## 项目结构

```
ai网站/
├── index.html          # 主页面结构
├── style.css           # 样式文件
├── script.js           # 核心逻辑
└── README.md           # 项目说明
```

## 核心功能实现

### 模式切换
- 支持生图模式和聊天模式无缝切换
- 动态更新 UI 界面和交互逻辑

### API 集成
- 标准 OpenAI 兼容格式
- 完善的错误处理和降级机制
- 支持并发图片生成

### 数据持久化
- 使用 localStorage 保存对话记录
- 支持页面刷新后恢复对话
- 导出功能支持 JSON 格式

## 浏览器兼容性

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

## 开发计划

- [ ] 支持更多 AI 模型选择
- [ ] 添加图片编辑功能
- [ ] 支持语音输入
- [ ] 添加主题切换
- [ ] 优化移动端体验

## 贡献指南

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

## 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情

## 联系方式

如有问题或建议，请通过以下方式联系：

- 提交 Issue: [GitHub Issues](https://github.com/your-username/ai-chat-image-generator/issues)
- 邮箱: your-email@example.com

## 致谢

- [硅基流动](https://cloud.siliconflow.cn) - 提供 AI 服务
- [Picsum Photos](https://picsum.photos) - 提供占位图服务
- [Google Fonts](https://fonts.google.com) - 提供字体服务

---

⭐ 如果这个项目对您有帮助，请给个 Star 支持一下！