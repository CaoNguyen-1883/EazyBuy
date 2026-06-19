CREATE TABLE payments (
    id                   BIGSERIAL       PRIMARY KEY,
    order_id             BIGINT          NOT NULL,
    amount               NUMERIC(38,2)   NOT NULL,
    status               VARCHAR(50)     NOT NULL CHECK (status IN ('SUCCESS', 'FAILED')),
    transaction_reference VARCHAR(100)   NOT NULL UNIQUE,
    created_at           TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_payments_order_id ON payments(order_id);
