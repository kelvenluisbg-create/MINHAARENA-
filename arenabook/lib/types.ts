export type Venue = {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  state: string | null;
  timezone: string;
  open_hour: number;
  close_hour: number;
  slot_minutes: number;
  currency: string;
};

export type Court = {
  id: string;
  venue_id: string;
  name: string;
  sport: string;
  price_cents: number;
  active: number;
};

export type BookingPublic = {
  id: string;
  venue_id: string;
  court_id: string;
  date: string;
  start_minute: number;
  end_minute: number;
  status: string;
  payment_method: string;
  amount_cents: number;
  expires_at: string | null;
};

export type BookingMe = {
  id: string;
  venue_id: string;
  court_id: string;
  user_id: string;
  date: string;
  start_minute: number;
  end_minute: number;
  status: string;
  payment_method: string;
  amount_cents: number;
  expires_at: string | null;
  pix_payload: string | null;
  court_name: string;
  venue_name: string;
};
