import { createContext, useContext } from 'react';
import { en, type Text } from './text';

export const TextContext = createContext<Text>(en);

/** The app's words, in the chosen language. */
export const useText = () => useContext(TextContext);
