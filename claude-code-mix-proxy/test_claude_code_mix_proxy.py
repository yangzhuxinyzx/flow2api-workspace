import unittest

import claude_code_mix_proxy as proxy


class RouteSelectionTests(unittest.TestCase):
    def test_fable_model_routes_to_fable_upstream(self):
        route, model = proxy.select_route("claude-fable-5")

        self.assertEqual(route.name, "fable")
        self.assertEqual(model, "claude-fable-5")

    def test_glm_routes_to_glm_upstream(self):
        route, model = proxy.select_route("glm-5.2")

        self.assertEqual(route.name, "glm")
        self.assertEqual(model, "glm-5.2")

    def test_sonnet_5_routes_to_kiro_upstream(self):
        route, model = proxy.select_route("claude-sonnet-5")

        self.assertEqual(route.name, "kiro")
        self.assertEqual(model, "claude-sonnet-5")

    def test_public_models_are_only_the_three_admin_mix_models(self):
        self.assertEqual(
            proxy.PUBLIC_MODELS,
            ["claude-fable-5", "glm-5.2", "claude-sonnet-5"],
        )

    def test_short_aliases_are_rejected(self):
        for model in ["fable", "kiro", "haiku"]:
            with self.subTest(model=model):
                with self.assertRaises(proxy.RouteError):
                    proxy.select_route(model)

    def test_unknown_model_rejected(self):
        with self.assertRaises(proxy.RouteError):
            proxy.select_route("not-a-real-model")


class FableClaudeCodeCompatibilityTests(unittest.TestCase):
    def test_fable_upstream_path_forces_beta_query(self):
        path = proxy.upstream_messages_path(proxy.FABLE_ROUTE, "/v1/messages")

        self.assertEqual(path, "/v1/messages?beta=true")

    def test_fable_upstream_path_preserves_existing_beta_query(self):
        path = proxy.upstream_messages_path(proxy.FABLE_ROUTE, "/v1/messages?beta=true")

        self.assertEqual(path, "/v1/messages?beta=true")

    def test_non_fable_upstream_path_does_not_force_beta_query(self):
        path = proxy.upstream_messages_path(proxy.GLM_ROUTE, "/v1/messages")

        self.assertEqual(path, "/v1/messages")

    def test_fable_beta_header_is_added_when_missing(self):
        merged = proxy.merge_anthropic_beta("", proxy.FABLE_REQUIRED_BETA)

        self.assertEqual(merged, proxy.FABLE_REQUIRED_BETA)

    def test_fable_beta_header_is_not_duplicated(self):
        merged = proxy.merge_anthropic_beta("claude-code-20250219", proxy.FABLE_REQUIRED_BETA)

        self.assertEqual(merged, "claude-code-20250219")


if __name__ == "__main__":
    unittest.main()
