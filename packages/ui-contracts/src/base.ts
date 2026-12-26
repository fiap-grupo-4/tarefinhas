import type { IconName } from '@app/icons';
import type { ReactNode } from 'react';
import type { BaseProps, ContainerProps, SpaceToken, SurfaceTone } from './common';

export type TextVariant =
  'display' | 'title' | 'subtitle' | 'body' | 'label' | 'caption';

export interface TextProps extends BaseProps {
  children: ReactNode;
  variant?: TextVariant;
  accessibilityLabel?: string;
}

export interface HeadingProps extends Omit<TextProps, 'variant'> {
  level?: 1 | 2 | 3;
}

export interface IconProps extends BaseProps {
  name: IconName;
  size?: 18 | 20 | 24 | 32 | 64 | 96;
  accessibilityLabel?: string;
}

export interface AvatarProps extends BaseProps {
  name: string;
  imageUrl?: string;
  size?: 40 | 56 | 80;
}

export interface SurfaceProps extends ContainerProps {
  padding?: SpaceToken;
  elevated?: boolean;
  tone?: SurfaceTone;
}

export interface StackProps extends ContainerProps {
  direction?: 'vertical' | 'horizontal';
  gap?: SpaceToken;
  align?: 'start' | 'center' | 'end' | 'stretch';
  justify?: 'start' | 'center' | 'end' | 'between';
}

export interface DividerProps extends BaseProps {
  orientation?: 'horizontal' | 'vertical';
  inset?: SpaceToken;
}
