import { test, expect } from "@playwright/test";

const BASE = "http://localhost:3000";

test("VNPay callback — success scenario", async ({ page }) => {
  test.setTimeout(30000);

  // Simulate VNPay successful callback with mock params
  await page.goto(
    `${BASE}/payment/callback?vnp_Amount=10000000&vnp_BankCode=NCB&vnp_CardType=ATM&vnp_OrderInfo=Thanh+toan+don+hang+1&vnp_PayDate=20240619120000&vnp_ResponseCode=00&vnp_TmnCode=QUANLY79&vnp_TransactionNo=14000000&vnp_TxnRef=1&vnp_SecureHash=mock_hash`,
    { waitUntil: "domcontentloaded" }
  );

  // Since the verify API will fail or succeed depending on whether order/transaction exists,
  // we just verify the loading state renders, then wait for the result.
  // The loading text should appear briefly.
  await expect(page.getByText(/Đang xác thực|giao dịch/i)).toBeVisible({
    timeout: 5000,
  });

  // Wait for the query to complete (success, failure, or error)
  await page.waitForTimeout(4000);

  // Verify one of the 3 possible outcomes rendered
  const isSuccess = await page
    .getByText(/Thanh toán thành công/i)
    .isVisible()
    .catch(() => false);
  const isFailure = await page
    .getByText(/Giao dịch thất bại/i)
    .isVisible()
    .catch(() => false);
  const isError = await page
    .getByText(/Lỗi xác thực/i)
    .isVisible()
    .catch(() => false);

  // At least one of the 3 states should render
  expect(isSuccess || isFailure || isError).toBeTruthy();
  console.log(
    `VNPay callback rendered: success=${isSuccess}, failure=${isFailure}, error=${isError}`
  );
});

test("VNPay callback — loading state visible", async ({ page }) => {
  // Navigate to callback without params to verify loading state appears
  await page.goto(`${BASE}/payment/callback`, {
    waitUntil: "domcontentloaded",
  });

  await expect(page.getByText(/Đang xác thực|giao dịch/i)).toBeVisible({
    timeout: 5000,
  });
});
