declare module 'react-pageflip' {
  import type * as React from 'react';

  export interface FlipBookProps {
    width: number;
    height: number;
    size?: 'fixed' | 'stretch';
    minWidth?: number;
    maxWidth?: number;
    minHeight?: number;
    maxHeight?: number;
    drawShadow?: boolean;
    flippingTime?: number;
    usePortrait?: boolean;
    startZIndex?: number;
    autoSize?: boolean;
    maxShadowOpacity?: number;
    showCover?: boolean;
    mobileScrollSupport?: boolean;
    clickEventForward?: boolean;
    useMouseEvents?: boolean;
    swipeDistance?: number;
    showPageCorners?: boolean;
    disableFlipByClick?: boolean;
    className?: string;
    style?: React.CSSProperties;
    startPage?: number;
    children?: React.ReactNode;
    onFlip?: (event: { data: number }) => void;
    onChangeOrientation?: (event: { data: string }) => void;
    onChangeState?: (event: { data: string }) => void;
    onInit?: (event: { data: unknown }) => void;
    onUpdate?: (event: { data: unknown }) => void;
  }

  const FlipBook: React.ForwardRefExoticComponent<
    FlipBookProps & React.RefAttributes<unknown>
  >;

  export default FlipBook;
}
