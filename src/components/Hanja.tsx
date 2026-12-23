/** 한자가 이어지는 구간. 괄호로 묶어 split 하면 한자 구간이 홀수 번째에 온다. */
const HAN = /(\p{Script=Han}+)/u;

/**
 * 한글 문장에 섞인 한자를 명조체로 바꿔 그린다.
 *
 * 한자만 고딕으로 두면 획이 뭉쳐 읽기 어렵고, 문장째 명조로 바꾸면 작은 한글이 약해진다.
 */
export function Hanja({ children }: { children: string }) {
  return children.split(HAN).map((part, index) =>
    index % 2 ? (
      <span key={index} className="hanja">
        {part}
      </span>
    ) : (
      part
    ),
  );
}
