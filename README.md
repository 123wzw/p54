# 古籍OCR校对系统

基于Python FastAPI和React的多人协同古籍OCR校对系统。

## 功能特性

- 📄 **PDF上传与OCR识别**：上传古籍扫描件PDF，自动调用OCR引擎识别文字
- 📜 **竖排古文展示**：按照古籍竖排格式展示识别结果
- 👥 **多人协同校对**：支持多人同时校对同一页，实时同步光标位置
- ✏️ **错字修改**：点击文字可修改识别错误的字符
- 🔖 **句读添加**：支持在字符前后添加标点符号
- 📝 **操作记录**：每次修改记录操作人和时间戳
- 🔄 **实时同步**：基于WebSocket实现修改事件实时广播

## 技术栈

### 后端
- Python 3.8+
- FastAPI
- PostgreSQL
- SQLAlchemy
- WebSocket
- Tesseract OCR

### 前端
- React 18
- Ant Design
- Vite
- Axios

## 项目结构

```
p54/
├── backend/                 # 后端代码
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py         # FastAPI主应用
│   │   ├── database.py     # 数据库配置
│   │   ├── models.py       # 数据库模型
│   │   ├── schemas.py      # Pydantic模型
│   │   ├── ocr_service.py  # OCR服务
│   │   ├── websocket_manager.py  # WebSocket管理
│   │   └── routers/        # 路由模块
│   │       ├── documents.py
│   │       ├── users.py
│   │       ├── proofreading.py
│   │       └── websocket.py
│   ├── requirements.txt
│   └── .env
├── frontend/               # 前端代码
│   ├── src/
│   │   ├── components/     # 组件
│   │   │   ├── UserLogin.jsx
│   │   │   └── VerticalTextEditor.jsx
│   │   ├── contexts/       # 上下文
│   │   │   └── UserContext.jsx
│   │   ├── pages/          # 页面
│   │   │   ├── HomePage.jsx
│   │   │   ├── UploadPage.jsx
│   │   │   ├── DocumentListPage.jsx
│   │   │   └── ProofreadingPage.jsx
│   │   ├── api/            # API调用
│   │   │   └── index.js
│   │   ├── styles/         # 样式
│   │   │   └── index.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## 快速开始

### 1. 环境准备

#### 安装Tesseract OCR（可选）
系统支持模拟OCR模式，如需真实OCR识别，请安装：

Windows:
- 下载: https://github.com/UB-Mannheim/tesseract/wiki
- 安装中文语言包: chi_sim, chi_tra

Linux:
```bash
sudo apt-get install tesseract-ocr tesseract-ocr-chi-sim tesseract-ocr-chi-tra
```

#### 安装PostgreSQL
确保PostgreSQL已安装并运行，创建数据库：
```sql
CREATE DATABASE ancient_ocr;
```

### 2. 后端启动

```bash
cd backend

# 安装依赖
pip install -r requirements.txt

# 配置环境变量（修改.env文件）
# DATABASE_URL=postgresql://用户名:密码@localhost:5432/ancient_ocr

# 启动服务
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

后端服务将在 http://localhost:8000 启动

API文档: http://localhost:8000/docs

### 3. 前端启动

```bash
cd frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

前端服务将在 http://localhost:3000 启动

## 使用说明

### 1. 登录
- 点击右上角"登录"按钮
- 输入用户名和昵称（可选）
- 系统会随机分配一个光标颜色

### 2. 上传古籍
- 点击"上传古籍"按钮
- 选择PDF文件上传
- 等待OCR识别完成

### 3. 开始校对
- 在文档列表中点击"校对"按钮
- 查看竖排展示的识别结果

### 4. 修改错字
- 点击需要修改的字符
- 在弹窗中输入正确的字符
- 点击"保存"

### 5. 添加句读
- 点击字符位置（字符上方或下方的标点符号）
- 选择要添加的标点符号
- 或选择"删除"移除标点

### 6. 查看历史
- 点击"历史记录"按钮
- 查看所有校对操作记录

## API接口

### 文档相关
- `POST /api/documents/upload` - 上传PDF文档
- `GET /api/documents` - 获取文档列表
- `GET /api/documents/{id}` - 获取文档详情
- `GET /api/documents/{id}/pages` - 获取文档页面列表
- `GET /api/documents/{id}/pages/{page_number}` - 获取页面详情
- `DELETE /api/documents/{id}` - 删除文档

### 用户相关
- `POST /api/users` - 创建用户
- `GET /api/users` - 获取用户列表
- `GET /api/users/{id}` - 获取用户详情
- `PUT /api/users/{id}` - 更新用户信息

### 校对相关
- `GET /api/proofreading/pages/{page_id}/text` - 获取页面文本
- `PUT /api/proofreading/pages/{page_id}/text` - 修改文字
- `PUT /api/proofreading/pages/{page_id}/punctuation` - 修改句读
- `GET /api/proofreading/pages/{page_id}/history` - 获取校对历史

### WebSocket
- `WS /ws/proofreading/{page_id}?user_id={user_id}` - 实时协同校对

## 注意事项

1. 如果没有安装Tesseract OCR，系统会使用模拟数据展示功能
2. 多人协同时，所有修改会实时同步给所有在线用户
3. 光标位置会以不同颜色显示其他用户的位置
4. 所有操作都会记录在历史记录中

## 许可证

MIT License
