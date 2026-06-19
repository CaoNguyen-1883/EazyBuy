CREATE TABLE categories (
    id          BIGSERIAL       PRIMARY KEY,
    name        VARCHAR(255)    NOT NULL UNIQUE,
    code        VARCHAR(100)    NOT NULL UNIQUE,
    description VARCHAR(500),
    created_at  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE products (
    id           BIGSERIAL       PRIMARY KEY,
    category_id  BIGINT          NOT NULL REFERENCES categories(id),
    name         VARCHAR(255)    NOT NULL,
    sku          VARCHAR(100)    NOT NULL UNIQUE,
    description  VARCHAR(1000),
    price        NUMERIC(38,2)   NOT NULL,
    is_active    BOOLEAN         NOT NULL DEFAULT true,
    created_at   TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_products_category_id ON products(category_id);
CREATE INDEX idx_products_is_active ON products(is_active);
