import { type FC, useState } from "react";
import { render, screen } from "test-utils";
import { RealtimeContext, realtimeContextDefault } from "@/context/realtime-context";
import type { AppStatusQueryResponse } from "@/models/app-status";
import { HttpResponse, http, server } from "@/testServer";
import Apps from "../index";

const emptyAppStatus: AppStatusQueryResponse = {
  data: [],
  errors: [],
  timestamp: 0,
};

/**
 * The Apps page writes REST-fallback data into the Realtime context, so the
 * test needs a provider whose appStatus is real state instead of the
 * static default from test-utils.
 */
const AppsWithStatefulContext: FC = () => {
  const [appStatus, setAppStatus] =
    useState<AppStatusQueryResponse>(emptyAppStatus);
  return (
    <RealtimeContext.Provider
      value={{ ...realtimeContextDefault, appStatus, setAppStatus }}
    >
      <Apps />
    </RealtimeContext.Provider>
  );
};

describe("Apps page", () => {
  test("falls back to REST when realtime has not delivered app status", async () => {
    // Regression test for raspiblitz#3608: if the single realtime warmup event
    // is missed, the page used to show a loading spinner forever.
    server.use(
      http.get("/api/apps/status", () =>
        HttpResponse.json({
          data: [
            {
              id: "rtl",
              version: "v0.15.0",
              installed: true,
              configured: true,
              status: "online",
            },
          ],
          errors: [],
          timestamp: 1700000000,
        }),
      ),
    );

    render(<AppsWithStatefulContext />);

    expect(await screen.findByText("Ride the Lightning")).toBeInTheDocument();
  });

  test("shows the refresh control while waiting for app status", async () => {
    server.use(
      http.get("/api/apps/status", () => HttpResponse.json(emptyAppStatus)),
    );

    render(<AppsWithStatefulContext />);

    expect(await screen.findByText("apps.refresh")).toBeInTheDocument();
  });
});
