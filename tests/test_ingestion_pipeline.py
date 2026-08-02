import unittest

from ingestion.pipeline import build_collection_name, get_supported_extensions


class IngestionPipelineTests(unittest.TestCase):
    def test_collection_name_is_stable_for_any_uploaded_file(self):
        self.assertEqual(build_collection_name("SOC.pdf"), "rag_documents")
        self.assertEqual(build_collection_name("Quarterly Report-2024.txt"), "rag_documents")

    def test_supported_extensions_include_common_document_types(self):
        extensions = get_supported_extensions()
        self.assertIn(".pdf", extensions)
        self.assertIn(".txt", extensions)
        self.assertIn(".md", extensions)


if __name__ == "__main__":
    unittest.main()
