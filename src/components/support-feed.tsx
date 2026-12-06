import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import { Heart, Quote, Users } from "lucide-react";
import { campaign, donorCountLabel, formatMoney } from "@/lib/campaign";
import {
  hasConfirmedAmount,
  supportMessageAt,
  supporterAt,
  supporterHeadline,
  supporterInitials,
  supporterTotal,
} from "@/lib/supporters";
import type { Supporter } from "@/lib/supporters";

type FeedProps = {
  list: Array<Supporter>;
};

export function SupportFeed({ list }: FeedProps): ReactElement {
  if (list.length === 0) {
    return (
      <div className="support-empty">
        <Heart size={15} className="shrink-0 text-primary" />
        <p>
          Ainda não há nomes no mural. As pessoas que entram nessa corrente aparecem aqui, com
          valor e mensagem quando confirmados.
        </p>
      </div>
    );
  }

  return (
    <div className="support-feed">
      <p className="support-feed__title">Quem já faz parte dessa corrente</p>
      <ul className="support-feed__list">
        {list.map((person: Supporter, index: number) => (
          <li className="support-item" key={`${person.name}-${index}`}>
            <span className="support-avatar" aria-hidden="true">
              {supporterInitials(person.name)}
            </span>
            <div className="min-w-0">
              <p className="support-item__head">
                <strong>{person.name}</strong>
                {person.amount === null ? null : (
                  <span className="support-item__amount">{formatMoney(person.amount)}</span>
                )}
              </p>
              {person.message === null ? null : (
                <p className="support-item__message">“{person.message}”</p>
              )}
            </div>
          </li>
        ))}
      </ul>
      <p className="support-feed__total">
        {list.length === 1 ? "1 pessoa faz parte" : `${list.length} pessoas fazem parte`} dessa
        corrente
        {hasConfirmedAmount(list) ? ` · ${formatMoney(supporterTotal(list))}` : ""}
      </p>
      <p className="support-feed__donors">
        <Users size={13} className="shrink-0" />
        {donorCountLabel(campaign.donorCount)}
      </p>
    </div>
  );
}

export function DonationNotifications({ list }: FeedProps): ReactElement | null {
  const [visible, setVisible] = useState(false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    let hideTimer = 0;
    let firstTimer = 0;
    let cycleTimer = 0;

    if (list.length > 0) {
      const show = (): void => {
        window.clearTimeout(hideTimer);
        setVisible(true);
        hideTimer = window.setTimeout(() => {
          setVisible(false);
        }, 6500);
      };

      firstTimer = window.setTimeout(() => {
        show();
      }, 4200);
      cycleTimer = window.setInterval(() => {
        setIndex((current: number) => current + 1);
        show();
      }, 15_000);
    }

    return () => {
      window.clearTimeout(firstTimer);
      window.clearInterval(cycleTimer);
      window.clearTimeout(hideTimer);
    };
  }, [list.length]);

  const supporter = supporterAt(index, list);

  if (supporter === null || !visible) {
    return null;
  }

  const money = supporter.amount === null ? "" : formatMoney(supporter.amount);
  const personalMessage = supporter.message;

  return (
    <div className="donation-note" role="status" aria-live="polite">
      <span className="support-avatar support-avatar--note" aria-hidden="true">
        {supporterInitials(supporter.name)}
      </span>
      <div className="min-w-0">
        <p className="donation-note__head">{supporterHeadline(supporter, money)}</p>
        <p className="donation-note__message">
          {personalMessage === null ? (
            <Heart size={11} className="shrink-0 text-gold" />
          ) : (
            <Quote size={11} className="shrink-0 text-gold" />
          )}
          {personalMessage ?? supportMessageAt(index)}
        </p>
      </div>
    </div>
  );
}
