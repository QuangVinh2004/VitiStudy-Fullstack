# === Tầng 1: Cài dependencies ===
# Hệ điều hành Alpine siêu nhẹ + Node 22 (khớp máy bạn)
FROM node:22-alpine AS deps
# Thư mục làm việc bên trong container
WORKDIR /app
# Bộ build cho bcrypt
RUN apk add --no-cache python3 make g++
# Copy trước để tận dụng Docker cache
COPY package.json package-lock.json ./
# Cài đúng bản lockfile, bỏ devDependencies (nodemon)
RUN npm ci --omit=dev

# === Tầng 2: Image chạy thật ===
# Bắt đầu lại từ nền sạch, bỏ lại g++/make
FROM node:22-alpine AS runner
WORKDIR /app
# Báo cho app đang chạy môi trường production
ENV NODE_ENV=production
# Cloud Run mặc định gửi traffic vào cổng 8080
ENV PORT=8080

# Lấy node_modules đã build từ tầng 1
COPY --from=deps /app/node_modules ./node_modules
COPY package.json app.js server.js ./
COPY src ./src

# Không chạy bằng root để an toàn hơn
USER node
# Ghi chú app nghe ở cổng 8080
EXPOSE 8080
# Lệnh chạy app khi container khởi động
CMD ["node", "server.js"]