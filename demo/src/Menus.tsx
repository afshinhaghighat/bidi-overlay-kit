import { Menu, MenuGroup, MenuItem, MenuList, MenuSeparator, MenuTrigger, type LogicalPlacement } from 'bidi-overlay-kit';

export type Lang = 'en' | 'fa' | 'he';

export const copy = {
  en: {
    trigger: 'File',
    new: 'New document',
    open: 'Open…',
    recent: 'Open recent',
    recent1: 'Quarterly report.docx',
    recent2: 'Travel itinerary.pdf',
    more: 'More files',
    archive: '2024 archive',
    archive2: '2023 archive',
    share: 'Share',
    email: 'Email',
    link: 'Copy link',
    export: 'Export as',
    pdf: 'PDF',
    html: 'HTML',
    md: 'Markdown',
    group: 'Document',
    rename: 'Rename',
    disabled: 'Delete (no permission)',
    exit: 'Close',
  },
  fa: {
    trigger: 'پرونده',
    new: 'سند جدید',
    open: 'باز کردن…',
    recent: 'پرونده‌های اخیر',
    recent1: 'گزارش فصلی.docx',
    recent2: 'برنامه سفر.pdf',
    more: 'پرونده‌های بیشتر',
    archive: 'بایگانی ۱۴۰۳',
    archive2: 'بایگانی ۱۴۰۲',
    share: 'اشتراک‌گذاری',
    email: 'ایمیل',
    link: 'کپی پیوند',
    export: 'خروجی به',
    pdf: 'PDF',
    html: 'HTML',
    md: 'مارک‌داون',
    group: 'سند',
    rename: 'تغییر نام',
    disabled: 'حذف (بدون دسترسی)',
    exit: 'بستن',
  },
  he: {
    trigger: 'קובץ',
    new: 'מסמך חדש',
    open: 'פתיחה…',
    recent: 'קבצים אחרונים',
    recent1: 'דוח רבעוני.docx',
    recent2: 'מסלול טיול.pdf',
    more: 'קבצים נוספים',
    archive: 'ארכיון 2024',
    archive2: 'ארכיון 2023',
    share: 'שיתוף',
    email: 'דוא״ל',
    link: 'העתקת קישור',
    export: 'ייצוא בתור',
    pdf: 'PDF',
    html: 'HTML',
    md: 'Markdown',
    group: 'מסמך',
    rename: 'שינוי שם',
    disabled: 'מחיקה (אין הרשאה)',
    exit: 'סגירה',
  },
} satisfies Record<Lang, Record<string, string>>;

export function FileMenu({
  lang,
  placement,
  onSelect,
  triggerClassName = 'btn',
  testId,
}: {
  lang: Lang;
  placement?: LogicalPlacement;
  onSelect?: (label: string) => void;
  triggerClassName?: string;
  testId?: string;
}) {
  const t = copy[lang];
  const pick = (label: string) => () => onSelect?.(label);
  return (
    <Menu placement={placement}>
      <MenuTrigger className={triggerClassName} data-testid={testId ? `${testId}-trigger` : undefined}>
        {t.trigger}
      </MenuTrigger>
      <MenuList data-testid={testId ? `${testId}-menu` : undefined}>
        <MenuItem onSelect={pick(t.new)}>{t.new}</MenuItem>
        <MenuItem onSelect={pick(t.open)}>{t.open}</MenuItem>
        <Menu>
          <MenuTrigger data-testid={testId ? `${testId}-recent` : undefined}>{t.recent}</MenuTrigger>
          <MenuList data-testid={testId ? `${testId}-submenu` : undefined}>
            <MenuItem onSelect={pick(t.recent1)}>{t.recent1}</MenuItem>
            <MenuItem onSelect={pick(t.recent2)}>{t.recent2}</MenuItem>
            <Menu>
              <MenuTrigger>{t.more}</MenuTrigger>
              <MenuList>
                <MenuItem onSelect={pick(t.archive)}>{t.archive}</MenuItem>
                <MenuItem onSelect={pick(t.archive2)}>{t.archive2}</MenuItem>
              </MenuList>
            </Menu>
          </MenuList>
        </Menu>
        <MenuSeparator />
        <Menu>
          <MenuTrigger>{t.share}</MenuTrigger>
          <MenuList>
            <MenuItem onSelect={pick(t.email)}>{t.email}</MenuItem>
            <MenuItem onSelect={pick(t.link)}>{t.link}</MenuItem>
            <Menu>
              <MenuTrigger>{t.export}</MenuTrigger>
              <MenuList>
                <MenuItem onSelect={pick(t.pdf)}>{t.pdf}</MenuItem>
                <MenuItem onSelect={pick(t.html)}>{t.html}</MenuItem>
                <MenuItem onSelect={pick(t.md)}>{t.md}</MenuItem>
              </MenuList>
            </Menu>
          </MenuList>
        </Menu>
        <MenuSeparator />
        <MenuGroup label={t.group}>
          <MenuItem onSelect={pick(t.rename)}>{t.rename}</MenuItem>
          <MenuItem disabled>{t.disabled}</MenuItem>
        </MenuGroup>
        <MenuSeparator />
        <MenuItem onSelect={pick(t.exit)}>{t.exit}</MenuItem>
      </MenuList>
    </Menu>
  );
}
