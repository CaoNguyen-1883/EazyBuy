CREATE TABLE orders (
    id            BIGSERIAL       PRIMARY KEY,
    user_id       BIGINT          NOT NULL,
    status        VARCHAR(50)     NOT NULL CHECK (status IN ('PENDING', 'CONFIRMED', 'FAILED')),
    total_amount  NUMERIC(38,2)   NOT NULL,
    created_at    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE order_items (
    id                    BIGSERIAL       PRIMARY KEY,
    order_id              BIGINT          NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id            BIGINT          NOT NULL,
    product_name_snapshot VARCHAR(255)    NOT NULL,
    unit_price_snapshot   NUMERIC(38,2)   NOT NULL,
    quantity              INT             NOT NULL CHECK (quantity > 0),
    line_total            NUMERIC(38,2)   NOT NULL
);

CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_order_items_order_id ON order_items(order_id);
