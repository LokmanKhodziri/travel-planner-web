"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import type { ApiUser } from "@/types/api";
import {
  detectBrowserTimezone,
  PROFILE_TIMEZONES,
} from "@/lib/timezones";
import {
  ASR_SCHOOLS,
  HIGH_LATITUDE_RULES,
  PRAYER_METHODS,
} from "@/lib/prayer-settings";
import {
  CURRENCY_OPTIONS,
  currencyLabel,
} from "@/lib/expense-categories";
import { Button } from "./ui/button";

interface ProfileFormProps {
  user: ApiUser;
}

export default function ProfileForm({ user }: ProfileFormProps) {
  const router = useRouter();
  const [name, setName] = useState(user.name ?? "");
  const [username, setUsername] = useState(user.username ?? "");
  const [homeCity, setHomeCity] = useState(user.homeCity ?? "");
  const [timezone, setTimezone] = useState(
    user.timezone ?? detectBrowserTimezone(),
  );
  const [preferredCurrency, setPreferredCurrency] = useState(
    user.preferredCurrency ?? "MYR",
  );
  const [autoConvertCurrency, setAutoConvertCurrency] = useState(
    user.autoConvertCurrency ?? false,
  );
  const [notifyFollows, setNotifyFollows] = useState(
    user.notifyFollows ?? true,
  );
  const [notifyTripShares, setNotifyTripShares] = useState(
    user.notifyTripShares ?? true,
  );
  const [notifyTripInvites, setNotifyTripInvites] = useState(
    user.notifyTripInvites ?? true,
  );
  const [notifyTripComments, setNotifyTripComments] = useState(
    user.notifyTripComments ?? true,
  );
  const [discoverable, setDiscoverable] = useState(
    user.discoverable ?? true,
  );
  const [prayerMethod, setPrayerMethod] = useState(user.prayerMethod ?? 2);
  const [asrSchool, setAsrSchool] = useState(user.asrSchool ?? 0);
  const [highLatitudeRule, setHighLatitudeRule] = useState(
    user.highLatitudeRule != null ? String(user.highLatitudeRule) : "",
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Name is required.");
      return;
    }

    const normalizedUsername = username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,30}$/.test(normalizedUsername)) {
      setError(
        "Username must be 3–30 characters using lowercase letters, numbers and underscores.",
      );
      return;
    }

    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      await api.updateProfile({
        name: trimmedName,
        username: normalizedUsername,
        homeCity: homeCity.trim() || null,
        timezone: timezone || null,
        preferredCurrency,
        autoConvertCurrency,
        notifyFollows,
        notifyTripShares,
        notifyTripInvites,
        notifyTripComments,
        discoverable,
        prayerMethod,
        asrSchool,
        highLatitudeRule: highLatitudeRule
          ? Number(highLatitudeRule)
          : null,
      });
      setMessage("Profile updated.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className='form-well space-y-4'>
      <div className='grid gap-4 sm:grid-cols-2'>
        <label className='block space-y-1 text-sm'>
          <span className='font-medium text-gray-700'>Display name</span>
          <input
            type='text'
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className='field'
            placeholder='Your name'
          />
        </label>
        <label className='block space-y-1 text-sm'>
          <span className='font-medium text-gray-700'>Username</span>
          <span className='relative block'>
            <span className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400'>
              @
            </span>
            <input
              type='text'
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase())}
              required
              minLength={3}
              maxLength={30}
              pattern='[a-z0-9_]{3,30}'
              autoCapitalize='none'
              autoCorrect='off'
              spellCheck={false}
              className='field pl-8'
              placeholder='yourname'
            />
          </span>
        </label>
      </div>
      <p className='text-xs text-gray-500'>
        Your username is public, so other travelers can find and follow you at
        /u/{username.trim().toLowerCase() || "yourname"}. Your email stays
        private.
      </p>
      <label className='flex items-start gap-2 rounded-lg border border-gray-200 bg-gray-50/60 p-3 text-sm'>
        <input
          type='checkbox'
          checked={discoverable}
          onChange={(event) => setDiscoverable(event.target.checked)}
          className='mt-0.5 h-4 w-4 rounded border-gray-300'
        />
        <span>
          <span className='font-medium text-gray-800'>
            Show me in Travelers
          </span>
          <span className='mt-0.5 block text-xs text-gray-500'>
            Lets other travelers find you by @{username || "username"} and see
            your public profile. Turn this off to stay out of search; a profile
            link you share still works.
          </span>
        </span>
      </label>
      <label className='block space-y-1 text-sm'>
        <span className='font-medium text-gray-700'>Email</span>
        <input
          type='email'
          value={user.email}
          readOnly
          className='w-full rounded-lg border border-gray-200 bg-gray-50 p-3 text-gray-600'
        />
      </label>
      <div className='grid gap-4 sm:grid-cols-2'>
      <label className='block space-y-1 text-sm'>
        <span className='font-medium text-gray-700'>Home city</span>
        <input
          type='text'
          value={homeCity}
          onChange={(e) => setHomeCity(e.target.value)}
          className='field'
          placeholder='e.g. Kuala Lumpur'
        />
      </label>
      <label className='block space-y-1 text-sm'>
        <span className='font-medium text-gray-700'>Home timezone</span>
        <select
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
          className='field'
        >
          {!PROFILE_TIMEZONES.some((item) => item.value === timezone) &&
            timezone && (
              <option value={timezone}>{timezone}</option>
            )}
          {PROFILE_TIMEZONES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
      </div>
      <p className='text-xs text-gray-500'>
        Home city and timezone help personalize prayer times and recommendations
        when you are planning from home.
      </p>

      <div
        id='notifications'
        className='space-y-2 rounded-xl border border-blue-200 bg-blue-50/50 p-3'
      >
        <div>
          <p className='text-sm font-semibold text-gray-900'>Notifications</p>
          <p className='text-xs text-gray-600'>
            Choose which in-app alerts appear in the bell. This does not hide
            anything from the app.
          </p>
        </div>
        <label className='flex items-center gap-2 text-sm text-gray-700'>
          <input
            type='checkbox'
            checked={notifyFollows}
            onChange={(event) => setNotifyFollows(event.target.checked)}
            className='h-4 w-4 rounded border-gray-300'
          />
          New followers
        </label>
        <label className='flex items-center gap-2 text-sm text-gray-700'>
          <input
            type='checkbox'
            checked={notifyTripShares}
            onChange={(event) => setNotifyTripShares(event.target.checked)}
            className='h-4 w-4 rounded border-gray-300'
          />
          Plans shared by travelers I follow
        </label>
        <label className='flex items-center gap-2 text-sm text-gray-700'>
          <input
            type='checkbox'
            checked={notifyTripInvites}
            onChange={(event) => setNotifyTripInvites(event.target.checked)}
            className='h-4 w-4 rounded border-gray-300'
          />
          Trip invites when I am added to a trip
        </label>
        <label className='flex items-center gap-2 text-sm text-gray-700'>
          <input
            type='checkbox'
            checked={notifyTripComments}
            onChange={(event) => setNotifyTripComments(event.target.checked)}
            className='h-4 w-4 rounded border-gray-300'
          />
          Comments on my trips
        </label>
      </div>

      <div className='space-y-3 rounded-xl border border-blue-200 bg-blue-50/50 p-3'>
        <div>
          <p className='text-sm font-semibold text-gray-900'>
            Travel expenses
          </p>
          <p className='text-xs text-gray-600'>
            Choose the currency you think in. Each trip still keeps its own
            currencies unless you opt in below.
          </p>
        </div>
        <div className='grid gap-3 sm:grid-cols-2'>
          <label className='block space-y-1 text-sm'>
            <span className='font-medium text-gray-700'>Preferred currency</span>
            <select
              value={preferredCurrency}
              onChange={(event) => setPreferredCurrency(event.target.value)}
              className='field'
            >
              {CURRENCY_OPTIONS.map((code) => (
                <option key={code} value={code}>
                  {code} · {currencyLabel(code)}
                </option>
              ))}
            </select>
          </label>
          <label className='flex items-start gap-2 rounded-lg border border-blue-100 bg-white p-3 text-sm'>
            <input
              type='checkbox'
              checked={autoConvertCurrency}
              onChange={(event) =>
                setAutoConvertCurrency(event.target.checked)
              }
              className='mt-0.5 h-4 w-4 rounded border-gray-300'
            />
            <span>
              <span className='font-medium text-gray-800'>
                Auto-convert trip expenses
              </span>
              <span className='mt-0.5 block text-xs text-gray-500'>
                Show a trip&apos;s expenses in your preferred currency by
                default. You can still change the display currency on any trip.
              </span>
            </span>
          </label>
        </div>
        <p className='text-xs text-gray-500'>
          Click “Save profile” below to apply these expense settings.
        </p>
      </div>

      <div className='space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3'>
        <div>
          <p className='text-sm font-semibold text-gray-900'>
            Prayer calculation
          </p>
          <p className='text-xs text-gray-600'>
            Applied to every trip&apos;s prayer times. JAKIM is the default for
            Malaysia.
          </p>
        </div>
        <div className='grid gap-3 sm:grid-cols-2'>
          <label className='block space-y-1 text-sm'>
            <span className='font-medium text-gray-700'>Calculation method</span>
            <select
              value={prayerMethod}
              onChange={(event) => setPrayerMethod(Number(event.target.value))}
              className='field'
            >
              {PRAYER_METHODS.map((method) => (
                <option key={method.value} value={method.value}>
                  {method.label}
                </option>
              ))}
            </select>
          </label>
          <label className='block space-y-1 text-sm'>
            <span className='font-medium text-gray-700'>Asr madhab</span>
            <select
              value={asrSchool}
              onChange={(event) => setAsrSchool(Number(event.target.value))}
              className='field'
            >
              {ASR_SCHOOLS.map((school) => (
                <option key={school.value} value={school.value}>
                  {school.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className='block space-y-1 text-sm'>
          <span className='font-medium text-gray-700'>
            High-latitude rule
          </span>
          <select
            value={highLatitudeRule}
            onChange={(event) => setHighLatitudeRule(event.target.value)}
            className='field'
          >
            {HIGH_LATITUDE_RULES.map((rule) => (
              <option key={rule.value || "auto"} value={rule.value}>
                {rule.label}
              </option>
            ))}
          </select>
          <span className='block text-xs text-gray-500'>
            Useful for trips far from the equator where twilight lasts all
            night.
          </span>
        </label>
      </div>

      {error && <p className='text-sm text-red-600'>{error}</p>}
      {message && <p className='text-sm text-emerald-700'>{message}</p>}
      <Button type='submit' disabled={saving}>
        {saving ? "Saving..." : "Save profile"}
      </Button>
    </form>
  );
}
