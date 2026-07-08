# 文件整理助手

一个本地网页小工具，用来把指定文件夹第一层文件按类型整理到子文件夹中。它会先扫描并显示预览，只有点击执行后才会移动文件。

## 功能

- 手动输入要整理的文件夹路径。
- 只扫描所选文件夹第一层文件，不递归处理子文件夹。
- 按扩展名整理到 `Images`、`Videos`、`Documents`、`Archives`、`Audio`、`Installers`、`Others`。
- 执行前显示预览表。
- 不删除文件，不覆盖文件。
- 如果目标文件已存在，自动追加编号，例如 `report (1).pdf`。

## 运行

```powershell
npm start
```

然后打开：

```text
http://localhost:3000
```

如果 3000 端口被占用，可以指定端口：

```powershell
$env:PORT=3010; npm start
```

## 测试

```powershell
npm test
npm run smoke
```

`npm run smoke` 会在系统临时目录创建测试文件夹并执行一次真实整理，用于验证扫描、重名处理和移动行为。

## 安全说明

- 首版不会递归整理子文件夹。
- 首版不会删除文件。
- 首版不会覆盖已有文件。
- 首版不会后台自动执行整理。
