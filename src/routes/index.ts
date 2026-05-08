import { Router } from "express";
import { authRouter } from "../modules/auth/auth.routes";
import { hostsRouter } from "../modules/hosts/hosts.routes";
import { meetingsRouter } from "../modules/meetings/meetings.routes";

const apiRouter = Router();

apiRouter.use("/auth", authRouter);
apiRouter.use("/hosts", hostsRouter);
apiRouter.use("/meetings", meetingsRouter);

export { apiRouter };
