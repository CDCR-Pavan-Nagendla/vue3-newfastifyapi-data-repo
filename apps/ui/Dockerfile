ARG APP_NAME
ARG APP_DIR
ARG BUILD_DIR=dist
ARG WORK_DIR=/workspace

FROM node:lts-iron as base
ARG WORK_DIR
RUN npm config set strict-ssl false
RUN npm install -g pnpm
RUN mkdir $WORK_DIR

FROM base as builder
ARG APP_NAME
ARG APP_DIR
ARG WORK_DIR
WORKDIR $WORK_DIR
RUN mkdir -p $APP_DIR
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY $APP_DIR/package.json ./$APP_DIR
RUN SKIP_PI=1 pnpm --filter $APP_NAME install --frozen-lockfile
COPY . .
ENV NODE_ENV=production
RUN pnpm --filter $APP_NAME build

FROM harbor.mt-ss.cdcr.ca.gov/base-images/nginx-unprivileged:1.27-bookworm
ARG APP_DIR
ARG BUILD_DIR
ARG WORK_DIR
COPY --from=builder $WORK_DIR/$APP_DIR/.build/nginx.conf /etc/nginx/nginx.conf
COPY --from=builder $WORK_DIR/$APP_DIR/.build/default.conf /etc/nginx/conf.d/default.conf
COPY --from=builder $WORK_DIR/$APP_DIR/$BUILD_DIR /app
EXPOSE 8080