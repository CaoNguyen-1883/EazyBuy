CREATE TABLE carts (
    id          BIGSERIAL       PRIMARY KEY,
    user_id     BIGINT          NOT NULL UNIQUE,
    created_at  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE cart_items (
    id                    BIGSERIAL       PRIMARY KEY,
    cart_id               BIGINT          NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
    product_id            BIGINT          NOT NULL,
    product_name_snapshot VARCHAR(255)    NOT NULL,
    price_snapshot        NUMERIC(38,2)   NOT NULL,
    quantity              INT             NOT NULL CHECK (quantity > 0),
    updated_at            TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_cart_items_cart_id ON cart_items(cart_id);
CREATE INDEX idx_carts_user_id ON carts(user_id);
