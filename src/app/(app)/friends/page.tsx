import Link from "next/link";
import { acceptFriend, declineFriend, unfriend } from "@/app/actions/friends";
import { FriendAddForm } from "@/components/FriendAddForm";
import { requireUser } from "@/lib/auth";
import {
  listFriends,
  listIncomingRequests,
  listOutgoingRequests,
  personLabel,
} from "@/lib/friends";

export default async function FriendsPage() {
  const user = await requireUser();
  const friends = listFriends(user.id);
  const incoming = listIncomingRequests(user.id);
  const outgoing = listOutgoingRequests(user.id);

  return (
    <main className="page">
      <section className="sheet stack">
        <div>
          <h1>Friends</h1>
          <p className="muted">
            Share your trade binder, and see what other people have for trade!
          </p>
        </div>
        <FriendAddForm />
      </section>

      {incoming.length > 0 ? (
        <section className="sheet stack">
          <h2>Received friend requests</h2>
          <ul className="friend-list">
            {incoming.map((request) => (
              <li key={request.id} className="friend-row">
                <span>{personLabel(request.person)}</span>
                <div className="row">
                  <form action={acceptFriend}>
                    <input type="hidden" name="requestId" value={request.id} />
                    <button className="btn solid" type="submit">
                      Accept
                    </button>
                  </form>
                  <form action={declineFriend}>
                    <input type="hidden" name="requestId" value={request.id} />
                    <button className="btn" type="submit">
                      Decline
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {outgoing.length > 0 ? (
        <section className="sheet stack">
          <h2>Pending</h2>
          <ul className="friend-list">
            {outgoing.map((request) => (
              <li key={request.id} className="friend-row">
                <span>{personLabel(request.person)}</span>
                <form action={declineFriend}>
                  <input type="hidden" name="requestId" value={request.id} />
                  <button className="btn" type="submit">
                    Cancel
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="sheet stack">
        <h2>Your friends</h2>
        {friends.length === 0 ? (
          <p className="empty">No friends yet. Send a request with their username or email.</p>
        ) : (
          <ul className="friend-list">
            {friends.map((friend) => (
              <li key={friend.id} className="friend-row">
                <Link href={`/friends/${friend.id}`}>{personLabel(friend)}</Link>
                <div className="row">
                  <Link className="btn solid" href={`/friends/${friend.id}`}>
                    View trade binder
                  </Link>
                  <form action={unfriend}>
                    <input type="hidden" name="friendId" value={friend.id} />
                    <button className="btn" type="submit">
                      Remove
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
