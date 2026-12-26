import { Highlight, type PrismTheme } from 'prism-react-renderer';
import type { ReactNode } from 'react';

/** Colors come from style.css, so the code follows the light and dark schemes of the page. */
const theme: PrismTheme = {
  plain: {},
  styles: [
    { types: ['comment'], style: { color: 'var(--code-comment)' } },
    { types: ['keyword'], style: { color: 'var(--code-keyword)' } },
    {
      types: ['string', 'template-string', 'attr-value', 'regex'],
      style: { color: 'var(--code-string)' },
    },
    { types: ['number', 'boolean', 'constant'], style: { color: 'var(--code-number)' } },
    { types: ['function', 'attr-name'], style: { color: 'var(--code-function)' } },
    { types: ['tag', 'class-name', 'builtin'], style: { color: 'var(--code-type)' } },
    { types: ['script', 'plain-text'], style: { color: 'var(--text)' } },
  ],
};

export const Source = ({ code }: { code: string }): ReactNode => (
  <details>
    <summary>Source</summary>
    <Highlight code={code.trimEnd()} language="tsx" theme={theme}>
      {({ tokens, getLineProps, getTokenProps }) => (
        <pre>
          {tokens.map((line, lineIndex) => (
            <div key={lineIndex} {...getLineProps({ line })}>
              {line.map((token, tokenIndex) => (
                <span key={tokenIndex} {...getTokenProps({ token })} />
              ))}
            </div>
          ))}
        </pre>
      )}
    </Highlight>
  </details>
);
