# Menggunakan base image Node.js Alpine yang ringan dan stabil
FROM node:18-alpine

# Menetapkan direktori kerja di dalam container
WORKDIR /app

# Salin file package.json dan package-lock.json (jika ada)
COPY package*.json ./

# Install dependensi Node.js
RUN npm install

# Salin folder 'data' yang berisi katalog.json ke dalam image
# Ini penting agar seeder bisa menemukan filenya
COPY data ./data

# Salin sisa dari kode aplikasi
COPY . .

# Expose port 3000
EXPOSE 3000

# Perintah default untuk menjalankan aplikasi
CMD [ "npm", "start" ]
