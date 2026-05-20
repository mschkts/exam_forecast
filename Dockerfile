FROM node:18-alpine

# Устанавливаем рабочую директорию
WORKDIR /app

# Копируем package.json
COPY package*.json ./

# Устанавливаем зависимости (без ci, так как нет lock-файла)
RUN npm install --production

# Копируем весь проект
COPY . .

# Создаём папку для базы данных
RUN mkdir -p /app/data

# Открываем порт
EXPOSE 3000

# Запускаем приложение
CMD ["node", "app.js"]
