import { Telegraf } from 'telegraf';
import { supabase } from '@/lib/supabase';
import { NextResponse } from 'next/server';

export async function POST(req) {
  try {
    const botToken = process.env.BOT_TOKEN;
    if (!botToken) {
       return NextResponse.json({ error: 'BOT_TOKEN is not configured' }, { status: 500 });
    }

    const body = await req.json();
    const { message, employee_id } = body;

    if (!message) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    const bot = new Telegraf(botToken);

    if (employee_id) {
      // Direct message
      const { data, error } = await supabase
        .from('employees')
        .select('telegram_chat_id')
        .eq('id', employee_id)
        .single();

      if (error || !data) {
        return NextResponse.json({ error: 'Employee not found' }, { status: 404 });
      }

      await bot.telegram.sendMessage(data.telegram_chat_id, message);
      return NextResponse.json({ success: true, mode: 'direct' });
    } else {
      // Broadcast message
      const { data, error } = await supabase
        .from('employees')
        .select('telegram_chat_id');

      if (error) {
        return NextResponse.json({ error: 'Failed to fetch employees' }, { status: 500 });
      }

      let successCount = 0;
      let failureCount = 0;

      // Send messages sequentially to respect rate limits
      for (const employee of data) {
        try {
          if (employee.telegram_chat_id) {
             await bot.telegram.sendMessage(employee.telegram_chat_id, message);
             successCount++;
          }
        } catch (err) {
          console.error(`Failed to send to ${employee.telegram_chat_id}:`, err);
          failureCount++;
        }
      }

      return NextResponse.json({ success: true, mode: 'broadcast', successCount, failureCount });
    }
  } catch (error) {
    console.error('Notify API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
