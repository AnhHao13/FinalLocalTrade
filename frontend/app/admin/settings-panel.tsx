'use client';

import { useEffect, useState, type FormEvent } from 'react';

import {
  api,
  errorMessage,
  text,
  translate,
  useResource,
  type Language,
} from '../api-client';
import { toast } from '../toast';

function SecretInput({
  name,
  placeholder,
  lang,
}: {
  name: string;
  placeholder: string;
  lang: Language;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <span className="secret-input">
      <input
        name={name}
        type={visible ? 'text' : 'password'}
        autoComplete="new-password"
        maxLength={500}
        placeholder={placeholder}
        spellCheck={false}
      />
      <button
        type="button"
        className="secret-toggle"
        aria-pressed={visible}
        onClick={() => setVisible(!visible)}
        aria-label={
          visible
            ? translate(lang, 'Ẩn khóa', 'Hide key')
            : translate(lang, 'Hiện khóa', 'Show key')
        }
      >
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
          {visible && <path d="M3 3l18 18" />}
        </svg>
      </button>
    </span>
  );
}

function TrashIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  );
}

type Setting = {
  key: string;
  group: string;
  secret: boolean;
  configured: boolean;
  source: 'admin' | 'none';
  value: string | null;
};

type Field = {
  key: string;
  vi: string;
  en: string;
  type?: string;
  placeholder?: string;
};
type Group = {
  id: string;
  vi: string;
  en: string;
  noteVi: string;
  noteEn: string;
  fields: Field[];
};

const GROUPS: Group[] = [
  {
    id: 'email',
    vi: 'Email (Gmail)',
    en: 'Email (Gmail)',
    noteVi:
      'Gửi mã OTP và thông báo đơn hàng. Bật xác minh 2 bước cho Gmail rồi tạo mật khẩu ứng dụng tại myaccount.google.com/apppasswords.',
    noteEn:
      'Sends OTP codes and order notices. Turn on 2-step verification, then create an app password at myaccount.google.com/apppasswords.',
    fields: [
      {
        key: 'GMAIL_USER',
        vi: 'Địa chỉ Gmail',
        en: 'Gmail address',
        type: 'email',
        placeholder: 'shop@gmail.com',
      },
      {
        key: 'GMAIL_APP_PASSWORD',
        vi: 'Mật khẩu ứng dụng',
        en: 'App password',
      },
      {
        key: 'EMAIL_FROM_NAME',
        vi: 'Tên người gửi',
        en: 'Sender name',
        placeholder: 'LocalTrade',
      },
    ],
  },
  {
    id: 'sepay',
    vi: 'Thanh toán SePay',
    en: 'SePay payments',
    noteVi:
      'Tài khoản nhận chuyển khoản và khóa API dùng để xác thực webhook từ SePay.',
    noteEn:
      'The receiving bank account and the API key used to verify SePay webhooks.',
    fields: [
      {
        key: 'SEPAY_BANK_CODE',
        vi: 'Mã ngân hàng',
        en: 'Bank code',
        placeholder: 'VCB, MB, ACB…',
      },
      {
        key: 'SEPAY_BANK_ACCOUNT_NO',
        vi: 'Số tài khoản',
        en: 'Account number',
        placeholder: '0123456789',
      },
      {
        key: 'SEPAY_ACCOUNT_NAME',
        vi: 'Tên chủ tài khoản',
        en: 'Account holder',
        placeholder: 'NGUYEN VAN A',
      },
      {
        key: 'SEPAY_WEBHOOK_API_KEY',
        vi: 'API key webhook',
        en: 'Webhook API key',
      },
    ],
  },
  {
    id: 'ghn',
    vi: 'Giao Hàng Nhanh (GHN)',
    en: 'Giao Hang Nhanh (GHN)',
    noteVi: 'Danh sách tỉnh/huyện/xã trong form địa chỉ giao hàng.',
    noteEn: 'Province, district and ward lists in the delivery address form.',
    fields: [{ key: 'GHN_API_TOKEN', vi: 'Token API', en: 'API token' }],
  },
  {
    id: 'goong',
    vi: 'Bản đồ Goong',
    en: 'Goong maps',
    noteVi: 'Gợi ý địa chỉ khi khách gõ số nhà, tên đường.',
    noteEn: 'Address suggestions while customers type their street address.',
    fields: [{ key: 'GOONG_API_KEY', vi: 'API key', en: 'API key' }],
  },
];

export function SettingsPanel({ lang }: { lang: Language }) {
  const t = (vi: string, en: string) => translate(lang, vi, en);
  const [revision, setRevision] = useState(0);
  const loaded = useResource<Setting[]>('localtrade/admin/settings');
  const [saved, setSaved] = useState<Setting[]>();
  const settings = saved ?? loaded.data;
  const [busy, setBusy] = useState<string>();
  const [origin, setOrigin] = useState('');
  const [active, setActive] = useState(GROUPS[0].id);
  useEffect(() => {
    queueMicrotask(() => setOrigin(window.location.origin));
  }, []);

  if (loaded.error && !settings)
    return (
      <p className="status error" role="alert">
        {loaded.error}
      </p>
    );
  if (!settings)
    return <p role="status">{t('Đang tải cài đặt…', 'Loading settings…')}</p>;
  const byKey = new Map(settings.map((item) => [item.key, item]));

  const run = async (group: string, action: () => Promise<string>) => {
    setBusy(group);
    try {
      toast(await action());
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setBusy(undefined);
    }
  };
  const store = async (values: Record<string, string | null>) => {
    const next = await api<Setting[]>('localtrade/admin/settings', 'PATCH', {
      values,
    });
    setSaved(next);
    setRevision((value) => value + 1);
  };

  const save = (group: Group) => (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values: Record<string, string | null> = {};
    for (const field of group.fields) {
      const current = byKey.get(field.key);
      const entered = text(form, field.key);
      if (current?.secret) {
        if (entered) values[field.key] = entered;
        continue;
      }
      if (entered !== (current?.value ?? ''))
        values[field.key] = entered || null;
    }
    if (!Object.keys(values).length) {
      toast(t('Không có thay đổi.', 'Nothing changed.'), 'info');
      return;
    }
    void run(group.id, async () => {
      await store(values);
      return t('Đã lưu.', 'Saved.');
    });
  };

  const clear = (group: Group, field: Field) => {
    if (
      !confirm(
        t(
          `Xóa giá trị "${field.vi}" đã lưu?`,
          `Remove the saved "${field.en}" value?`,
        ),
      )
    )
      return;
    void run(group.id, async () => {
      await store({ [field.key]: null });
      return t('Đã xóa.', 'Removed.');
    });
  };

  const source = (item?: Setting) => {
    if (item?.source === 'admin')
      return <span className="tag">{t('Đã cấu hình', 'Configured')}</span>;
    return (
      <span className="tag neutral settings-missing">
        {t('Chưa cấu hình', 'Not set')}
      </span>
    );
  };

  return (
    <div className="settings-grid">
      <div
        className="settings-tabs"
        role="tablist"
        aria-label={t('Nhóm cài đặt', 'Settings groups')}
      >
        {GROUPS.map((group) => (
          <button
            key={group.id}
            role="tab"
            id={`tab-${group.id}`}
            aria-selected={active === group.id}
            aria-controls={`panel-${group.id}`}
            className={active === group.id ? 'active' : ''}
            onClick={() => setActive(group.id)}
          >
            <span>{t(group.vi, group.en)}</span>
            {active === group.id && <i className="dot" aria-hidden />}
          </button>
        ))}
      </div>
      <p className="settings-intro">
        {t(
          'Khóa và thông tin kết nối được lưu mã hóa trong cơ sở dữ liệu và có hiệu lực ngay, không cần khởi động lại máy chủ. Ô bí mật không hiển thị lại giá trị, để trống để giữ nguyên.',
          'Keys are stored encrypted in the database and take effect immediately, no restart needed. Secret fields never show their value; leave them blank to keep it.',
        )}
      </p>
      {GROUPS.filter((group) => group.id === active).map((group) => (
        <section
          key={group.id}
          id={`panel-${group.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${group.id}`}
          className="panel settings-group"
        >
          <header>
            <h2>{t(group.vi, group.en)}</h2>
            <p>{t(group.noteVi, group.noteEn)}</p>
          </header>
          <form
            key={revision}
            className="form-stack"
            onSubmit={save(group)}
            autoComplete="off"
          >
            {group.fields.map((field) => {
              const item = byKey.get(field.key);
              return (
                <div key={field.key} className="settings-field">
                  <label>
                    <span className="settings-label">
                      {t(field.vi, field.en)} {source(item)}
                    </span>
                    {item?.secret ? (
                      <SecretInput
                        name={field.key}
                        lang={lang}
                        placeholder={
                          item.configured
                            ? t(
                                '•••••••• (để trống để giữ nguyên)',
                                '•••••••• (leave blank to keep)',
                              )
                            : t('Chưa có', 'Not set')
                        }
                      />
                    ) : (
                      <input
                        name={field.key}
                        type={field.type ?? 'text'}
                        maxLength={500}
                        defaultValue={item?.value ?? ''}
                        placeholder={field.placeholder}
                      />
                    )}
                  </label>
                  {item?.source === 'admin' && (
                    <button
                      type="button"
                      className="icon-button danger"
                      disabled={Boolean(busy)}
                      aria-label={t(
                        `Xóa ${t(field.vi, field.en)}`,
                        `Remove ${t(field.vi, field.en)}`,
                      )}
                      title={t('Xóa', 'Remove')}
                      onClick={() => clear(group, field)}
                    >
                      <TrashIcon />
                    </button>
                  )}
                </div>
              );
            })}
            <button className="button" disabled={Boolean(busy)}>
              {busy === group.id ? t('Đang lưu…', 'Saving…') : t('Lưu', 'Save')}
            </button>
          </form>
          {group.id === 'sepay' && origin && (
            <p className="settings-hint">
              {t(
                'URL webhook khai báo trên SePay:',
                'Webhook URL to register in SePay:',
              )}{' '}
              <code>{origin}/api/payments/webhook/sepay</code>
            </p>
          )}
          {group.id === 'email' && (
            <form
              className="inline-field settings-test"
              onSubmit={(event) => {
                event.preventDefault();
                const to = text(new FormData(event.currentTarget), 'to');
                void run('email', async () => {
                  await api('localtrade/admin/settings/test-email', 'POST', {
                    to,
                  });
                  return t(
                    `Đã gửi email kiểm tra tới ${to}.`,
                    `Test email sent to ${to}.`,
                  );
                });
              }}
            >
              <label>
                {t('Gửi thử tới', 'Send a test to')}
                <input
                  name="to"
                  type="email"
                  required
                  placeholder="ban@example.com"
                />
              </label>
              <button className="secondary" disabled={Boolean(busy)}>
                {t('Gửi email thử', 'Send test email')}
              </button>
            </form>
          )}
        </section>
      ))}
    </div>
  );
}
