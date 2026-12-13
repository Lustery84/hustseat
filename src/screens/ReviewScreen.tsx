import {
  ArrowRight,
  Camera,
  Check,
  Flag,
  Info,
  Star,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { ReviewItem, ReviewMode, ReviewOrigin, Room } from "@/types/study";

interface ReviewScreenProps {
  room: Room;
  origin: ReviewOrigin;
  formId: string;
  onSubmit: (
    roomId: string,
    payload: Omit<ReviewItem, "id" | "roomId" | "createdAt" | "author">,
  ) => void;
  onValidationChange?: (canSubmit: boolean) => void;
}

const POSITIVE_TAGS = ["Có ổ cắm", "Wifi mạnh", "Điều hòa mát", "Yên tĩnh"];
const ISSUE_TAGS = ["Ổ cắm hỏng / Mất điện", "Quá ồn", "Điều hòa yếu", "Hết chỗ thực tế"];

const RATING_LABELS = ["", "Rất tệ", "Chưa tốt", "Tạm ổn", "Tốt", "Rất tốt"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function ReviewScreen({ room, formId, onSubmit, onValidationChange }: ReviewScreenProps) {
  const reduceMotion = useReducedMotion();
  const [mode, setMode] = useState<ReviewMode>("review");
  const [rating, setRating] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  const [imageName, setImageName] = useState<string | undefined>(undefined);
  const [fileError, setFileError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const fileReadIdRef = useRef(0);

  useEffect(() => {
    return () => {
      fileReadIdRef.current += 1;
    };
  }, []);

  const canSubmit = mode === "review" ? rating > 0 : tags.length > 0 || comment.trim().length > 0;

  useEffect(() => {
    onValidationChange?.(canSubmit);
  }, [canSubmit, onValidationChange]);

  const toggleTag = (tag: string) => {
    setSubmitError("");
    setTags((current) =>
      current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag],
    );
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setFileError("");
    if (!file) return;

    if (file.size > MAX_IMAGE_BYTES) {
      setFileError("Ảnh vượt quá dung lượng tối đa 5MB. Vui lòng chọn ảnh nhỏ hơn.");
      event.target.value = "";
      return;
    }

    const readId = ++fileReadIdRef.current;
    const reader = new FileReader();
    reader.onload = () => {
      if (fileReadIdRef.current !== readId) return;
      if (typeof reader.result === "string") {
        setImageUrl(reader.result);
        setImageName(file.name);
      }
    };
    reader.onerror = () => {
      if (fileReadIdRef.current !== readId) return;
      setFileError("Không thể đọc tệp ảnh này. Vui lòng thử lại.");
    };
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    fileReadIdRef.current += 1;
    setImageUrl(undefined);
    setImageName(undefined);
    setFileError("");
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit) {
      setSubmitError(
        mode === "review"
          ? "Vui lòng chọn từ 1 đến 5 sao trước khi gửi đánh giá."
          : "Vui lòng chọn ít nhất một sự cố hoặc nhập mô tả chi tiết.",
      );
      return;
    }

    const hasIssueTag = tags.some((t) => ISSUE_TAGS.includes(t));
    onSubmit(room.id, {
      mode,
      rating: mode === "review" ? rating : 0,
      tags,
      comment: comment.trim(),
      imageUrl,
      imageName,
      isIssueAlert: mode === "issue" || hasIssueTag,
    });
  };

  return (
    <motion.form
      id={formId}
      onSubmit={handleSubmit}
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.2 }}
      className="space-y-5"
    >
      {/* Target Room Strip */}
      <section className="flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
        <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] font-mono text-sm font-extrabold text-white">
          {room.building}
        </span>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[var(--text-muted)]">
            {room.id} · {room.floor}
          </div>
          <h1 className="truncate text-base font-bold text-[var(--text-primary)]">{room.name}</h1>
          <div className="text-xs text-[var(--text-muted)]">
            {room.people !== undefined
              ? `Hiện tại ${room.people}/${room.capacity} người đang ngồi`
              : `Sức chứa ${room.capacity} chỗ theo TKB`}
          </div>
        </div>
      </section>

      {/* Mode Switch: Review vs Issue Report */}
      <section className="space-y-2">
        <span className="block text-xs font-semibold text-[var(--text-muted)]">
          Hình thức phản hồi
        </span>
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-1.5">
          <button
            type="button"
            onClick={() => {
              setMode("review");
              setSubmitError("");
            }}
            className={`min-h-[44px] rounded-xl px-3 py-2 text-sm font-bold transition-colors ${
              mode === "review"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]"
            }`}
          >
            Đánh giá phòng
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("issue");
              setSubmitError("");
            }}
            className={`min-h-[44px] rounded-xl px-3 py-2 text-sm font-bold transition-colors ${
              mode === "issue"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]"
            }`}
          >
            Báo cáo sự cố
          </button>
        </div>
      </section>

      {/* 1-5 Star Rating (shown in Review mode) */}
      {mode === "review" && (
        <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 text-center shadow-[0_12px_30px_rgba(15,23,42,0.04)]">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Trải nghiệm tổng thể thế nào?
            </h2>
            <p className="text-xs text-[var(--text-muted)]">Chạm để chấm từ 1 đến 5 sao</p>
          </div>

          <div
            className="flex items-center justify-center gap-2"
            role="radiogroup"
            aria-label="Chấm điểm sao"
          >
            {[1, 2, 3, 4, 5].map((star) => {
              const active = star <= rating;
              return (
                <button
                  key={star}
                  type="button"
                  role="radio"
                  aria-checked={rating === star}
                  aria-label={`${star} sao`}
                  onClick={() => {
                    setRating(star);
                    setSubmitError("");
                  }}
                  className={`inline-flex h-12 w-12 items-center justify-center rounded-xl transition-transform active:scale-[0.94] ${
                    active
                      ? "bg-amber-50 text-amber-500 dark:bg-amber-500/15 dark:text-amber-300"
                      : "bg-[var(--surface-subtle)] text-[var(--text-muted)]"
                  }`}
                >
                  <Star size={28} weight={active ? "fill" : "regular"} aria-hidden="true" />
                </button>
              );
            })}
          </div>

          <div className="text-sm font-bold text-[var(--text-primary)]">
            {rating === 0 ? "Chưa chọn số sao" : RATING_LABELS[rating]}
          </div>
        </section>
      )}

      {/* Quick Condition & Issue Tags */}
      <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-[0_12px_30px_rgba(15,23,42,0.04)]">
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[var(--text-muted)]">
            {mode === "issue" ? "Chọn sự cố gặp phải" : "Tình trạng nổi bật"}
          </div>
          <div className="flex flex-wrap gap-2">
            {(mode === "issue" ? ISSUE_TAGS : [...POSITIVE_TAGS, ...ISSUE_TAGS.slice(0, 2)]).map(
              (tag) => {
                const active = tags.includes(tag);
                const isDanger = ISSUE_TAGS.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleTag(tag)}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-transform active:scale-[0.98] ${
                      active
                        ? isDanger
                          ? "border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200"
                          : "border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
                        : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-primary)]"
                    }`}
                  >
                    {isDanger ? (
                      <Flag size={13} weight={active ? "fill" : "regular"} aria-hidden="true" />
                    ) : active ? (
                      <Check size={13} weight="bold" aria-hidden="true" />
                    ) : null}
                    {tag}
                  </button>
                );
              },
            )}
          </div>
        </div>

        {/* Controlled Comment Textarea with Explicit Label */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="review-comment"
              className="text-xs font-semibold text-[var(--text-muted)]"
            >
              Nhận xét chi tiết
            </label>
            <span className="font-mono text-xs text-[var(--text-muted)]">{comment.length}/400</span>
          </div>
          <textarea
            id="review-comment"
            rows={4}
            maxLength={400}
            value={comment}
            onChange={(event) => {
              setComment(event.target.value);
              setSubmitError("");
            }}
            placeholder={
              mode === "issue"
                ? "Mô tả vị trí ổ cắm hỏng, thiết bị lỗi hoặc khu vực đang quá ồn..."
                : "Phòng có đủ ổ điện không? Điều hòa và độ ồn hiện tại thế nào?"
            }
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 text-base leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
          <p className="text-xs text-[var(--text-muted)]">
            Gợi ý: ghi rõ số dãy ngồi để các bạn sinh viên khác dễ tham khảo.
          </p>
        </div>

        {/* Photo Upload with Preview & 5MB Validation */}
        <div className="space-y-2 pt-1">
          <label
            htmlFor="review-photo"
            className="block text-xs font-semibold text-[var(--text-muted)]"
          >
            Ảnh thực tế phòng hoặc ổ cắm (tùy chọn)
          </label>

          {imageUrl ? (
            <div className="relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-2">
              <img
                src={imageUrl}
                alt={imageName ?? "Ảnh xem trước"}
                className="h-44 w-full rounded-lg object-cover"
              />
              <div className="mt-2 flex items-center justify-between gap-2 px-1">
                <span className="truncate text-xs font-medium text-[var(--text-primary)]">
                  {imageName}
                </span>
                <button
                  type="button"
                  onClick={clearImage}
                  className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full bg-[var(--surface-card)] px-2.5 text-xs font-bold text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
                >
                  <X size={14} aria-hidden="true" />
                  Xóa ảnh
                </button>
              </div>
            </div>
          ) : (
            <label
              htmlFor="review-photo"
              className="flex min-h-[96px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-4 text-center transition-colors hover:border-[var(--accent-border)]"
            >
              <input
                id="review-photo"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="sr-only"
              />
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-card)] text-[var(--accent)] dark:text-[var(--accent-soft-text)]">
                <Camera size={20} aria-hidden="true" />
              </span>
              <span className="text-sm font-bold text-[var(--text-primary)]">
                Chọn ảnh từ thiết bị
              </span>
              <span className="text-xs text-[var(--text-muted)]">JPG, PNG tối đa 5MB</span>
            </label>
          )}

          {fileError && (
            <p
              role="alert"
              className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400"
            >
              <WarningCircle size={15} weight="fill" aria-hidden="true" />
              {fileError}
            </p>
          )}
        </div>
      </section>

      {submitError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200"
        >
          <WarningCircle size={16} weight="fill" aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      )}

      <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 text-xs leading-relaxed text-[var(--text-muted)]">
        <Info
          size={16}
          className="mt-0.5 shrink-0 text-[var(--accent)] dark:text-[var(--accent-soft-text)]"
          aria-hidden="true"
        />
        <span>
          Phản hồi của bạn được hiển thị ngay trên trang chi tiết phòng để sinh viên Bách Khoa nắm
          tình hình thực tế.
        </span>
      </div>
    </motion.form>
  );
}

interface ReviewFooterProps {
  formId: string;
  origin: ReviewOrigin;
  canSubmit: boolean;
}

export function ReviewFooter({ formId, origin, canSubmit }: ReviewFooterProps) {
  return (
    <div className="frosted-dock sticky bottom-0 z-30 space-y-1.5 border-t border-[var(--border-subtle)] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
      <button
        type="submit"
        form={formId}
        className={`flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white transition-transform active:scale-[0.98] ${
          canSubmit
            ? "bg-[var(--accent)] shadow-[0_12px_24px_rgba(185,28,28,0.26)] hover:bg-[var(--accent-hover)]"
            : "bg-slate-400 dark:bg-slate-700"
        }`}
      >
        Gửi phản hồi
        <ArrowRight size={17} aria-hidden="true" />
      </button>
      <div className="text-center text-xs text-[var(--text-muted)]">
        Gửi xong sẽ quay lại {origin === "session" ? "Phiên ngồi học" : "Chi tiết phòng"}
      </div>
    </div>
  );
}
