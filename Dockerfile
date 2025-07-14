FROM node:24-slim

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Fix the key thing: make .vite-temp writable
RUN mkdir -p node_modules/.vite-temp && chmod -R 777 node_modules/.vite-temp

CMD ["npm", "run", "test"]
