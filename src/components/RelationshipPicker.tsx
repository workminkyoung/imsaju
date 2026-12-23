'use client';

import { useEffect, useRef, useState } from 'react';
import { distinctNames } from '@/lib/compatibilityView';
import { withJosa } from '@/lib/josa';
import {
  RELATIONSHIP_TYPES,
  describeRelationship,
  findRelationship,
  relationshipTypeOf,
  type RelationshipId,
  type RelationshipType,
} from '@/lib/relationship';

interface Props {
  aName: string;
  bName: string;
  value: RelationshipId;
  onChange: (id: RelationshipId) => void;
}

/**
 * 두 사람의 이름과 관계.
 *
 * 종류를 먼저 고르고, 위아래가 있는 관계만 누가 위인지 이어서 묻는다. 방향까지 받는 이유는
 * 같은 십신이라도 누가 위인지에 따라 정반대로 읽히기 때문이다. 방향을 고르기 전에는 관계가
 * 정해진 것이 아니므로 onChange 를 부르지 않는다.
 *
 * 궁합 결과 카드(CompatibilityHero) 맨 위에 놓인다. 다 고르면 한 줄로 접어 바로 아래 점수가
 * 카드의 주인공이 되게 한다.
 */
export function RelationshipPicker({ aName, bName, value, onChange }: Props) {
  // 처음에는 기본값(동료)이 들어 있을 뿐 고른 것이 아니므로 펼쳐 둔다.
  const [open, setOpen] = useState(true);
  const [chosen, setChosen] = useState(false);
  /** 방향을 고르는 중인 종류. 없으면 지금 관계의 종류를 보여 준다. */
  const [draft, setDraft] = useState<RelationshipType | null>(null);

  const changeRef = useRef<HTMLButtonElement>(null);
  const firstTypeRef = useRef<HTMLButtonElement>(null);
  const toggled = useRef(false);

  // 누른 버튼이 사라지므로 키보드 초점을 이어 줄 자리로 옮긴다.
  useEffect(() => {
    if (!toggled.current) return;
    toggled.current = false;
    (open ? firstTypeRef : changeRef).current?.focus({ preventScroll: true });
  }, [open]);

  function toggle(next: boolean) {
    toggled.current = true;
    setDraft(null);
    setOpen(next);
  }

  function complete(id: RelationshipId) {
    onChange(id);
    setChosen(true);
    toggle(false);
  }

  const type = draft ?? relationshipTypeOf(value);
  const names = distinctNames(aName, bName);
  const people = [
    { key: 'a', name: names.a },
    { key: 'b', name: names.b },
  ] as const;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-page">
            {aName} <span className="text-gold">↔</span> {bName}
          </h2>
          <p className="mt-1 text-body text-muted" aria-live="polite">
            {open && !chosen
              ? '두 사람은 어떤 관계인가요?'
              : `현재 관계: ${
                  value === 'peer'
                    ? '동료'
                    : describeRelationship(findRelationship(value)!, people[0].name, people[1].name)
                }`}
          </p>
        </div>

        {(!open || chosen) && (
          <button
            ref={changeRef}
            type="button"
            onClick={() => toggle(!open)}
            aria-expanded={open}
            className="btn-secondary text-label"
          >
            {open ? '닫기' : '관계 변경'}
          </button>
        )}
      </div>

      {open && (
        <>
          <div role="group" aria-label="관계 유형" className="mt-6 grid max-w-form grid-cols-3 gap-2">
            {RELATIONSHIP_TYPES.map((item, index) => (
              <Choice
                key={item.id}
                buttonRef={index === 0 ? firstTypeRef : undefined}
                active={item.id === type.id}
                onClick={() => ('only' in item ? complete(item.only) : setDraft(item))}
              >
                {item.label}
              </Choice>
            ))}
          </div>
          <p className="mt-2 text-help text-muted">{type.hint}</p>

          {'whenUpper' in type && (
            <div className="mt-6">
              <p id="relationship-upper" className="text-title">
                누가 {type.upper}인가요?
              </p>
              <div
                role="group"
                aria-labelledby="relationship-upper"
                className="mt-3 grid max-w-form grid-cols-2 gap-2"
              >
                {people.map(({ key, name }) => (
                  <Choice
                    key={key}
                    active={type.whenUpper[key] === value}
                    onClick={() => complete(type.whenUpper[key])}
                  >
                    {withJosa(name, '이/가')} {type.upper}
                  </Choice>
                ))}
              </div>
            </div>
          )}

          <p className="mt-4 text-help text-muted">
            관계는 <strong>풀이의 관점만 바꿉니다.</strong> 궁합 점수는 그대로입니다.
          </p>
        </>
      )}
    </div>
  );
}

function Choice({
  active,
  onClick,
  buttonRef,
  children,
}: {
  active: boolean;
  onClick: () => void;
  buttonRef?: React.Ref<HTMLButtonElement>;
  children: React.ReactNode;
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className="choice min-h-12 px-2 py-2 text-input"
    >
      {children}
    </button>
  );
}
