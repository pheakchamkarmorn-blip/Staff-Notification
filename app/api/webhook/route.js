import { Telegraf } from 'telegraf';
import { supabase } from '@/lib/supabase';
import { NextResponse } from 'next/server';

export async function POST(req) {
  try {
    const botToken = process.env.BOT_TOKEN;
    if (!botToken) {
       console.error("BOT_TOKEN is missing");
       return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }

    const bot = new Telegraf(botToken);

    // Handle /start command inline within the webhook processing
    bot.start(async (ctx) => {
      const telegram_chat_id = String(ctx.message.chat.id);
      const full_name = ctx.from.first_name + (ctx.from.last_name ? ` ${ctx.from.last_name}` : '');
      const default_position = 'Staff'; // Default position

      try {
        // Upsert into Supabase (if telegram_chat_id exists, update)
        const { error } = await supabase
          .from('employees')
          .upsert({
            telegram_chat_id,
            full_name,
            position: default_position,
          }, { onConflict: 'telegram_chat_id' }); // Supabase upsert onConflict requires unique constraint

        if (error) {
          console.error('Error saving employee:', error);
          ctx.reply('There was an error registering your account. Please try again later.');
        } else {
          ctx.reply(`Welcome ${full_name}! You have been registered successfully as ${default_position}. You will now receive staff notifications here.`);
        }
      } catch (err) {
        console.error('Unexpected error:', err);
        ctx.reply('An unexpected error occurred.');
      }
    });

    const body = await req.json();
    
    // Process the update with Telegraf
    await bot.handleUpdate(body);
    
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Error handling webhook:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
