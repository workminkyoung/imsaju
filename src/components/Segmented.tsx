'use client';

interface Props<T extends string> {
  /** 라디오 묶음 이름. 첫 버튼의 id 로도 쓴다(오류가 나면 여기로 초점을 옮긴다) */
  name: string;
  /** 스크린리더가 읽을 묶음 이름표의 id */
  labelledBy: string;
  options: readonly { value: T; label: string }[];
  value: T | '';
  onChange: (value: T) => void;
  /** 오류 문구의 id. 있으면 잘못된 칸으로 표시한다 */
  errorId?: string;
  className?: string;
}

/**
 * 둘 가운데 하나를 고르는 이어진 버튼.
 *
 * 겉모습만 버튼이고 실제로는 라디오라서 화살표 키로 옮길 수 있고, 아직 고르지 않은 상태도 있다.
 */
export function Segmented<T extends string>({
  name, labelledBy, options, value, onChange, errorId, className = '',
}: Props<T>) {
  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      aria-describedby={errorId}
      aria-invalid={Boolean(errorId)}
      aria-required
      className={`segmented ${className}`}
    >
      {options.map((option, index) => (
        <label key={option.value} className="choice text-input">
          <input
            id={index === 0 ? name : undefined}
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            className="sr-only"
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}
