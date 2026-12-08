'use client';

import { useState } from 'react';
import Link from 'next/link';

import {
  money,
  slugify,
  translate,
  type Language,
  type Listing,
} from './api-client';
import { pageOf, Pager } from './table-tools';

export type Review = {
  id: number;
  rating: number;
  content: string;
  createdAt?: string;
  user?: { name: string };
};

function parseDescription(text: string) {
  const prose: string[] = [];
  const specs: [string, string][] = [];
  for (const block of text
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean)) {
    const lines = block.split('\n');
    const pairs = lines.map((line) =>
      /^([^:\n]{2,40}):\s+(.+)$/.exec(line.trim()),
    );
    if (pairs.every(Boolean))
      pairs.forEach((match) => specs.push([match![1], match![2]]));
    else prose.push(block);
  }
  return { prose, specs };
}

function Stars({ value, label }: { value: number; label: string }) {
  return (
    <span className="pd-stars" role="img" aria-label={label}>
      {Array.from({ length: 5 }, (_, index) => (
        <span
          key={index}
          aria-hidden
          className={index < Math.round(value) ? 'on' : undefined}
        >
          ★
        </span>
      ))}
    </span>
  );
}

type Props = {
  item: Listing;
  lang: Language;
  reviews: Review[];
  reviewsLoading?: boolean;
  verifying?: boolean;
  canMessage?: boolean;
  adding?: number;
  onAdd: (skuId: number, quantity: number) => void;
  onBuy: (skuId: number, quantity: number) => void;
  onMessage: () => void;
  onHome: () => void;
  onProducts: () => void;
  onCategory: (slug: string) => void;
};

export function ProductPage({
  item,
  lang,
  reviews,
  reviewsLoading,
  verifying,
  canMessage,
  adding,
  onAdd,
  onBuy,
  onMessage,
  onHome,
  onProducts,
  onCategory,
}: Props) {
  const t = (vi: string, en: string) => translate(lang, vi, en);
  const { product } = item;
  const images = product.images.length ? product.images : [];
  const [shown, setShown] = useState(0);
  const firstInStock =
    product.skus.find((sku) => sku.stock > 0) ?? product.skus[0];
  const [skuId, setSkuId] = useState(firstInStock?.id);
  const sku =
    product.skus.find((option) => option.id === skuId) ?? firstInStock;
  const [quantity, setQuantity] = useState(1);
  const [reviewPage, setReviewPage] = useState(1);
  const reviewRows = pageOf(reviews, reviewPage, 5);
  const max = Math.max(1, sku?.stock ?? 1);
  const amount = Math.min(quantity, max);
  const { prose, specs } = parseDescription(item.description);
  const average = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : 0;
  const category = product.categories[0];
  const shop = product.createdBy?.shop?.name;
  const date = (value?: string) =>
    value
      ? new Intl.DateTimeFormat(lang === 'vi' ? 'vi-VN' : 'en-GB').format(
          new Date(value),
        )
      : '—';

  return (
    <article className="pd">
      {verifying ? (
        <p className="pd-verified" role="status">
          <span aria-hidden>✓</span>
          {t(
            'Mã hợp lệ. Sản phẩm này đã được quản trị viên LocalTrade xác thực OCOP.',
            'Valid code. LocalTrade administrators verified this OCOP product.',
          )}
        </p>
      ) : (
        <nav
          className="breadcrumb"
          aria-label={t('Vị trí trang', 'Breadcrumb')}
        >
          <button onClick={onHome}>{t('Trang chủ', 'Home')}</button>
          <span aria-hidden>›</span>
          <button onClick={onProducts}>{t('Sản phẩm', 'Products')}</button>
          {category && (
            <>
              <span aria-hidden>›</span>
              <button onClick={() => onCategory(slugify(category.name))}>
                {category.name}
              </button>
            </>
          )}
          <span aria-hidden>›</span>
          <span aria-current="page">{product.name}</span>
        </nav>
      )}

      <div className="pd-main">
        <div className="pd-gallery">
          <div className="pd-photo">
            {images[shown] ? (
              <img src={images[shown]} alt={product.name} />
            ) : (
              <div className="origin-visual" aria-hidden>
                <span>✳</span>
                <small>{item.province}</small>
              </div>
            )}
            <span className="pd-photo-badge">OCOP {item.stars} ★</span>
          </div>
          {images.length > 1 && (
            <div
              className="pd-thumbs"
              role="group"
              aria-label={t('Ảnh sản phẩm', 'Product photos')}
            >
              {images.map((src, index) => (
                <button
                  key={src}
                  type="button"
                  aria-pressed={index === shown}
                  onClick={() => setShown(index)}
                  aria-label={t(`Ảnh ${index + 1}`, `Photo ${index + 1}`)}
                >
                  <img src={src} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pd-info">
          <div className="pd-badges">
            <span className="tag">
              ✓ {t('Đã xác thực OCOP', 'OCOP verified')}
            </span>
            {category && <span className="tag neutral">{category.name}</span>}
          </div>
          <h1>{product.name}</h1>
          <p className="pd-sub">
            <Stars
              value={item.stars}
              label={t(
                `Hạng OCOP ${item.stars} sao`,
                `${item.stars}-star OCOP`,
              )}
            />
            <span>
              {t(`OCOP ${item.stars} sao`, `${item.stars}-star OCOP`)}
            </span>
            {reviews.length > 0 && (
              <span>
                · {average.toFixed(1)}/5 (
                {t(`${reviews.length} đánh giá`, `${reviews.length} reviews`)})
              </span>
            )}
          </p>
          <div className="pd-price">
            <strong>{money(sku?.price ?? product.basePrice)}</strong>
            {sku?.value && sku.value !== 'Mặc định' && (
              <span>/ {sku.value}</span>
            )}
          </div>
          {prose[0] && <p className="pd-intro">{prose[0]}</p>}

          <dl className="pd-facts">
            <div>
              <dt>{t('Chủ thể sản xuất', 'Producer')}</dt>
              <dd>{item.producer}</dd>
            </div>
            <div>
              <dt>{t('Tỉnh/thành', 'Province')}</dt>
              <dd>{item.province}</dd>
            </div>
            {shop && (
              <div>
                <dt>{t('Gian hàng', 'Shop')}</dt>
                <dd>{shop}</dd>
              </div>
            )}
          </dl>

          {!verifying && (
            <>
              {product.skus.length > 1 && (
                <fieldset className="pd-variants">
                  <legend>{t('Quy cách', 'Size')}</legend>
                  <div>
                    {product.skus.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={option.id === sku?.id}
                        onClick={() => {
                          setSkuId(option.id);
                          setQuantity(1);
                        }}
                        className={option.stock > 0 ? undefined : 'sold-out'}
                      >
                        {option.value ?? money(option.price)}
                        {option.stock <= 0 && (
                          <small>{t('Hết', 'Sold out')}</small>
                        )}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              <div className="pd-buy">
                <div
                  className="pd-qty"
                  role="group"
                  aria-label={t('Số lượng', 'Quantity')}
                >
                  <button
                    type="button"
                    aria-label={t('Giảm', 'Decrease')}
                    disabled={amount <= 1}
                    onClick={() => setQuantity(amount - 1)}
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={max}
                    value={amount}
                    aria-label={t('Số lượng', 'Quantity')}
                    onChange={(event) =>
                      setQuantity(
                        Math.max(
                          1,
                          Math.min(max, Number(event.target.value) || 1),
                        ),
                      )
                    }
                  />
                  <button
                    type="button"
                    aria-label={t('Tăng', 'Increase')}
                    disabled={amount >= max}
                    onClick={() => setQuantity(amount + 1)}
                  >
                    +
                  </button>
                </div>
                <span
                  className={`pd-stock${sku && sku.stock > 0 ? '' : ' out'}`}
                >
                  {sku && sku.stock > 0
                    ? sku.stock <= 5
                      ? t(
                          `Chỉ còn ${sku.stock} sản phẩm`,
                          `Only ${sku.stock} left`,
                        )
                      : t(`Còn ${sku.stock} sản phẩm`, `${sku.stock} in stock`)
                    : t('Tạm hết hàng', 'Out of stock')}
                </span>
              </div>

              <div className="pd-actions">
                <button
                  className="button"
                  disabled={!sku || sku.stock <= 0 || Boolean(adding)}
                  onClick={() => sku && onAdd(sku.id, amount)}
                >
                  <i className="bag-icon" aria-hidden />
                  {sku && adding === sku.id
                    ? t('Đang thêm…', 'Adding…')
                    : t('Thêm vào giỏ', 'Add to cart')}
                </button>
                <button
                  className="secondary"
                  disabled={!sku || sku.stock <= 0 || Boolean(adding)}
                  onClick={() => sku && onBuy(sku.id, amount)}
                >
                  {t('Mua ngay', 'Buy now')}
                </button>
                {canMessage && (
                  <button className="flat" onClick={onMessage}>
                    ✉ {t('Nhắn người bán', 'Message seller')}
                  </button>
                )}
              </div>
            </>
          )}

          <ul className="pd-trust">
            <li>
              <span aria-hidden>✓</span>
              {t(
                'Hồ sơ OCOP đã được kiểm duyệt',
                'OCOP file reviewed by an admin',
              )}
            </li>
            <li>
              <span aria-hidden>▦</span>
              {t('Tra cứu nguồn gốc bằng mã QR', 'Origin traceable by QR code')}
            </li>
            <li>
              <span aria-hidden>₫</span>
              {t(
                'Thanh toán chuyển khoản qua SePay',
                'Bank transfer via SePay',
              )}
            </li>
          </ul>
        </div>
      </div>

      <div className="pd-sections">
        <section className="pd-card" aria-labelledby="pd-description">
          <h2 id="pd-description">{t('Mô tả sản phẩm', 'Description')}</h2>
          {prose.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {specs.length > 0 && (
            <>
              <h3>{t('Thông tin chi tiết', 'Details')}</h3>
              <dl className="pd-specs">
                {specs.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        </section>
        <aside className="pd-card pd-origin" aria-labelledby="pd-origin">
          <h2 id="pd-origin">{t('Nguồn gốc OCOP', 'OCOP origin')}</h2>
          <dl className="pd-specs">
            <div>
              <dt>{t('Chủ thể', 'Producer')}</dt>
              <dd>{item.producer}</dd>
            </div>
            <div>
              <dt>{t('Tỉnh/thành', 'Province')}</dt>
              <dd>{item.province}</dd>
            </div>
            <div>
              <dt>{t('Hạng', 'Rating')}</dt>
              <dd>
                {'★'.repeat(item.stars)}{' '}
                {t(`${item.stars} sao`, `${item.stars} stars`)}
              </dd>
            </div>
            <div>
              <dt>{t('Mã chứng nhận', 'Certificate')}</dt>
              <dd>{item.certificate}</dd>
            </div>
            <div>
              <dt>{t('Ngày duyệt', 'Verified on')}</dt>
              <dd>{date(item.reviewedAt)}</dd>
            </div>
          </dl>
          {!verifying && item.publicCode && (
            <Link
              className="button pd-verify"
              href={`/verify/${item.publicCode}`}
            >
              ▦ {t('Mở trang xác thực QR', 'Open QR verification')}
            </Link>
          )}
          {verifying && (
            <Link
              className="button pd-verify"
              href={`/products/${slugify(product.name)}-${item.productId}`}
            >
              {t('Xem sản phẩm trong cửa hàng', 'View in the shop')} ↗
            </Link>
          )}
        </aside>
      </div>

      {!verifying && (
        <section className="pd-card pd-reviews" aria-labelledby="pd-reviews">
          <div className="pd-reviews-head">
            <h2 id="pd-reviews">
              {t('Đánh giá của người mua', 'Customer reviews')}
            </h2>
            {reviews.length > 0 && (
              <p>
                <strong>{average.toFixed(1)}</strong>/5{' '}
                <Stars value={average} label={`${average.toFixed(1)}/5`} /> ·{' '}
                {t(`${reviews.length} đánh giá`, `${reviews.length} reviews`)}
              </p>
            )}
          </div>
          {reviewsLoading && (
            <p role="status">{t('Đang tải đánh giá…', 'Loading reviews…')}</p>
          )}
          {!reviewsLoading && reviews.length === 0 && (
            <p className="empty">
              {t(
                'Sản phẩm chưa có đánh giá. Đánh giá được mở sau khi đơn hàng giao thành công.',
                'No reviews yet. Reviews open once an order is delivered.',
              )}
            </p>
          )}
          <ul className="pd-review-list">
            {reviewRows.rows.map((review) => (
              <li key={review.id}>
                <span className="pd-avatar" aria-hidden>
                  {(review.user?.name ?? '?').slice(0, 1).toUpperCase()}
                </span>
                <div>
                  <strong>
                    {review.user?.name ?? t('Người mua', 'Customer')}
                  </strong>
                  <Stars value={review.rating} label={`${review.rating}/5`} />
                  {review.createdAt && <small>{date(review.createdAt)}</small>}
                  <p>{review.content}</p>
                </div>
              </li>
            ))}
          </ul>
          <Pager
            lang={lang}
            page={reviewRows.page}
            pages={reviewRows.pages}
            total={reviewRows.total}
            size={5}
            onPage={setReviewPage}
          />
        </section>
      )}
    </article>
  );
}
