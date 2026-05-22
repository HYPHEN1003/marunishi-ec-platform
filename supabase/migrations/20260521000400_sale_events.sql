-- sale_events: セールイベント共通マスタ
CREATE TABLE sale_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mall_type TEXT NOT NULL CHECK (mall_type IN ('rakuten', 'yahoo', 'qoo10', 'all')),
  event_name TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  event_type TEXT NOT NULL
    CHECK (event_type IN ('super_sale', 'marathon', 'mega_wari', 'paypay', '5_10_day', 'other')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_date >= start_date)
);

CREATE INDEX idx_sale_events_dates ON sale_events (start_date, end_date);
CREATE INDEX idx_sale_events_mall ON sale_events (mall_type, start_date);

COMMENT ON TABLE sale_events IS 'セールイベント共通マスタ（楽天SS/マラソン/Qoo10/PayPay等）';
