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
import { Button } from "./ui/button";

interface ProfileFormProps {
  user: ApiUser;
}

export default function ProfileForm({ user }: ProfileFormProps) {
  const router = useRouter();
  const [name, setName] = useState(user.name ?? "");
  const [homeCity, setHomeCity] = useState(user.homeCity ?? "");
  const [timezone, setTimezone] = useState(
    user.timezone ?? detectBrowserTimezone(),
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

    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      await api.updateProfile({
        name: trimmedName,
        homeCity: homeCity.trim() || null,
        timezone: timezone || null,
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
