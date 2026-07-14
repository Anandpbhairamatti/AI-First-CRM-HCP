import { configureStore, createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface InteractionState {
  id: number | null;
  hcp_name: string;
  date: string;
  time: string;
  interaction_type: string;
  attendees: string;
  topics_discussed: string;
  materials_shared: string[];
  samples_distributed: string[];
  sentiment: string;
  outcomes: string;
  follow_up_actions: string;
}

export interface ChatMessage {
  id: string;
  text: string;
  sender: 'user' | 'ai';
}

interface AppState {
  interaction: InteractionState;
  chatHistory: ChatMessage[];
  isLoading: boolean;
}

const initialInteractionState: InteractionState = {
  id: null,
  hcp_name: '',
  date: '',
  time: '',
  interaction_type: '',
  attendees: '',
  topics_discussed: '',
  materials_shared: [],
  samples_distributed: [],
  sentiment: '',
  outcomes: '',
  follow_up_actions: '',
};

const initialState: AppState = {
  interaction: initialInteractionState,
  chatHistory: [],
  isLoading: false,
};

const appSlice = createSlice({
  name: 'app',
  initialState,
  reducers: {
    updateInteraction: (state, action: PayloadAction<Partial<InteractionState>>) => {
      state.interaction = { ...state.interaction, ...action.payload };
    },
    addChatMessage: (state, action: PayloadAction<ChatMessage>) => {
      state.chatHistory.push(action.payload);
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
  },
});

export const { updateInteraction, addChatMessage, setLoading } = appSlice.actions;

export const store = configureStore({
  reducer: {
    app: appSlice.reducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
