                                                                 # ============================
                                                                 #  |  DOCKERFILE DE LA API  |
                                                                 # ============================


                      #  Construir la imagen del backend en 2 etapas: una instala dependencias y otra, mínima, ejecuta la API.

                                                          #  Uso: docker compose up -d --build backend




                                                                # =============================
                                                                #  |  ETAPA 1: CONSTRUCCIÓN  |
                                                                # =============================


                                                      #  1.- Imagen de Node 20 en Alpine (Linux muy ligero).

                                              #  2.- npm ci instala EXACTAMENTE las versiones de package-lock.json.

                                            #  3.- --omit=dev → no instala herramientas de desarrollo (nodemon, etc.).

FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev


                                                                  # ==========================
                                                                  #  |  ETAPA 2: EJECUCIÓN  |
                                                                  # ==========================


                                   #  1.- Imagen limpia: solo lleva node_modules y el código, sin herramientas de construcción.

                                  #  2.- dumb-init → reenvía señales correctamente (SIGTERM detiene el proceso, no lo deja zombie).

                                          #  3.- Se crea el usuario 'app' sin privilegios: la API NUNCA corre como root.

                                             #  4.- EXPOSE 3000 → puerto de la API dentro de la red de Docker.

FROM node:20-alpine
RUN apk add --no-cache dumb-init \
    && addgroup -S app && adduser -S app -G app
WORKDIR /app
COPY --from=build --chown=app:app /app/node_modules ./node_modules
COPY --chown=app:app . .
USER app
EXPOSE 3000


                                                                       # ================
                                                                       #  |  ARRANQUE  |
                                                                       # ================


                                                #  1.- dumb-init arranca primero y después ejecuta node server.js.

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "server.js"]
