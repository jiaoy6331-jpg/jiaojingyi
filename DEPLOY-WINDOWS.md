# 把网站发布给别人访问（Windows 11）

当前项目已经准备好部署配置。最简单的方式是使用 GitHub + Render。

## 1. 把项目上传到 GitHub

1. 注册或登录 GitHub。
2. 新建一个私有仓库，例如 `second-loop-vintage`。
3. 把这个项目文件夹中的全部文件上传到仓库。
4. 不要上传 `data` 文件夹、`.env` 或任何真实密码。

## 2. 在 Render 创建网站

1. 打开 https://render.com 并登录。
2. 选择 **New → Blueprint**。
3. 连接刚刚创建的 GitHub 仓库。
4. Render 会自动读取项目中的 `render.yaml`。
5. 按提示填写环境变量：
   - `ADMIN_USER`：后台管理员账号
   - `ADMIN_PASSWORD`：一个新的强密码，不要使用示例密码
6. 创建服务并等待部署完成。

部署完成后，Render 会提供一个公开网址，例如：

`https://second-loop-vintage.onrender.com`

后台地址是在网址后面加 `/admin`。

## 3. 重要说明

项目已经配置了 `/var/data` 持久化磁盘，用于保存商品、活动和本地上传图片。没有持久化磁盘时，平台重启或重新部署可能清空这些数据。

在线支付没有接入，客户仍然通过后台设置的微信号联系成交。

Render 官方部署说明：

- https://render.com/docs/deploy-node-express-app
- https://render.com/docs/disks
