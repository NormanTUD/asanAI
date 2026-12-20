FROM php:8.3-apache-bookworm
LABEL asanai.e2e.layout=4

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates curl xvfb x11vnc novnc websockify openbox tigervnc-standalone-server tigervnc-common zip \
    nodejs npm libonig-dev build-essential autoconf pkg-config re2c \
    libnss3 libnspr4 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 \
    libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 \
    libpango-1.0-0 libcairo2 libasound2 libgtk-3-0 libdbus-1-3 libexpat1 \
    libx11-6 libx11-xcb1 libxcb1 libxcb-dri3-0 libxext6 libxi6 libxtst6 \
    libgl1 libegl1 libvulkan1 libxshmfence1 \
    libjpeg62-turbo-dev libpng-dev libwebp-dev \
    fonts-liberation xdg-utils \
    && rm -rf /var/lib/apt/lists/*

RUN docker-php-ext-install mbstring \
    && docker-php-ext-configure gd --with-jpeg --with-webp \
    && docker-php-ext-install gd \
    && pecl install xdebug \
    && docker-php-ext-enable xdebug

RUN a2enmod rewrite headers env \
    && (a2dismod status || true) \
    && sed -ri 's/AllowOverride None/AllowOverride All/g' /etc/apache2/apache2.conf \
    && echo 'ServerName localhost' >> /etc/apache2/apache2.conf

COPY package.json /opt/e2e/package.json
WORKDIR /opt/e2e
RUN npm install --no-audit --no-fund \
    && npx playwright install chromium
ENV NODE_PATH=/opt/e2e/node_modules
WORKDIR /var/www/html

RUN printf 'auto_prepend_file=/var/www/html/tests/e2e/php_coverage_bootstrap.php\nxdebug.mode=coverage\npost_max_size=32M\nupload_max_filesize=16M\ndisplay_errors=Off\nlog_errors=On\n' > /usr/local/etc/php/conf.d/zz-e2e.ini \
    && printf 'PassEnv ASANAI_E2E_MODE ASANAI_E2E_COVERAGE_DIR XDEBUG_MODE\n' > /etc/apache2/conf-available/e2e.conf \
    && a2enconf e2e

COPY docker-entrypoint.sh /usr/local/bin/asanai-e2e-entrypoint
RUN chmod +x /usr/local/bin/asanai-e2e-entrypoint

ENTRYPOINT ["/usr/local/bin/asanai-e2e-entrypoint"]
