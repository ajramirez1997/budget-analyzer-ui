/** One admin-editable app setting. */
export interface AdminSettingItem {
  key: string
  value: string
}

export interface AdminSettingsData {
  settings: AdminSettingItem[]
}

export interface UpdateAppSettingsRequest {
  receipt_monthly_quota: string
  price_deal_threshold_pct: string
  reminder_lead_days: string
  max_ocr_attempts: string
}
